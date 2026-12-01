const express = require('express');
const QRCode = require('qrcode');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { upload } = require('../middleware/upload');
const { generateDocNumber } = require('../services/sequenceService');
const { createNotification } = require('../services/notificationService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

const createDispatchSchema = z.object({
  salesOrderId: z.coerce.number().int().positive(),
  productionJobId: z.coerce.number().int().positive().optional().nullable(),
  boxCount: z.coerce.number().int().positive().default(1),
  totalWeightKg: z.coerce.number().positive().default(1.0),
  packingList: z.array(z.any()).optional().default([]),
  courierName: z.string().optional().nullable(),
  trackingNumber: z.string().optional().nullable(),
});

router.get(
  '/',
  requirePermissions('dispatch.read'),
  asyncHandler(async (req, res) => {
    const params = [];
    let where = 'WHERE 1=1';
    if (req.user.roleSlug === 'customer' && req.user.customerId) {
      params.push(req.user.customerId);
      where += ` AND so.customer_id = $${params.length}`;
    }
    const list = await query(
      `SELECT d.*, so.order_number, c.company_name AS customer_name, pj.job_number, pj.batch_number
       FROM dispatches d
       JOIN sales_orders so ON so.id = d.sales_order_id
       JOIN customers c ON c.id = so.customer_id
       LEFT JOIN production_jobs pj ON pj.id = d.production_job_id
       ${where}
       ORDER BY d.created_at DESC`,
      params
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/',
  requirePermissions('dispatch.write'),
  validateBody(createDispatchSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const created = await withTransaction(async (client) => {
      const soRes = await client.query('SELECT * FROM sales_orders WHERE id = $1', [b.salesOrderId]);
      if (soRes.rows.length === 0) throw new AppError(404, 'Sales order not found');
      const so = soRes.rows[0];

      const dispatchNumber = await generateDocNumber('dispatches', 'dispatch_number', 'DSP', client);
      const challanNumber = await generateDocNumber('dispatches', 'challan_number', 'CHL', client);
      const barcodeValue = `PCBFP-${dispatchNumber}`;
      const qrData = JSON.stringify({
        dispatchNumber,
        challanNumber,
        orderNumber: so.order_number,
        qty: so.quantity,
        barcode: barcodeValue,
      });

      const ins = await client.query(
        `INSERT INTO dispatches (
          dispatch_number, challan_number, sales_order_id, production_job_id,
          packed_by, box_count, total_weight_kg, packing_list, barcode_value,
          qr_code_data, courier_name, tracking_number, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'packing') RETURNING *`,
        [
          dispatchNumber, challanNumber, b.salesOrderId, b.productionJobId || null,
          req.user.id, b.boxCount, b.totalWeightKg, JSON.stringify(b.packingList),
          barcodeValue, qrData, b.courierName || null, b.trackingNumber || null,
        ]
      );
      return ins.rows[0];
    });
    res.status(201).json({ success: true, data: created });
  })
);

router.get(
  '/:id/qrcode',
  requirePermissions('dispatch.read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const dRes = await query('SELECT * FROM dispatches WHERE id = $1', [id]);
    if (dRes.rows.length === 0) throw new AppError(404, 'Dispatch not found');
    const dataUrl = await QRCode.toDataURL(dRes.rows[0].qr_code_data || dRes.rows[0].barcode_value);
    res.json({
      success: true,
      data: {
        dispatchNumber: dRes.rows[0].dispatch_number,
        barcodeValue: dRes.rows[0].barcode_value,
        qrDataUrl: dataUrl,
      },
    });
  })
);

router.patch(
  '/:id/status',
  requirePermissions('dispatch.write'),
  upload.single('podFile'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { status, courierName, trackingNumber, podNotes } = req.body;

    const updated = await withTransaction(async (client) => {
      const existing = await client.query('SELECT * FROM dispatches WHERE id = $1 FOR UPDATE', [id]);
      if (existing.rows.length === 0) throw new AppError(404, 'Dispatch not found');
      const d = existing.rows[0];

      const isDispatched = status === 'dispatched' || status === 'in_transit';
      const isDelivered = status === 'delivered';

      const upd = await client.query(
        `UPDATE dispatches
         SET status = COALESCE($1, status),
             courier_name = COALESCE($2, courier_name),
             tracking_number = COALESCE($3, tracking_number),
             pod_notes = COALESCE($4, pod_notes),
             pod_file_path = COALESCE($5, pod_file_path),
             approved_by = CASE WHEN $1 = 'approved' THEN $6 ELSE approved_by END,
             dispatched_at = CASE WHEN $7 THEN COALESCE(dispatched_at, NOW()) ELSE dispatched_at END,
             delivered_at = CASE WHEN $8 THEN COALESCE(delivered_at, NOW()) ELSE delivered_at END,
             updated_at = NOW()
         WHERE id = $9
         RETURNING *`,
        [
          status, courierName || null, trackingNumber || null, podNotes || null,
          req.file ? req.file.path : null, req.user.id, isDispatched, isDelivered, id,
        ]
      );

      if (isDispatched || isDelivered) {
        await client.query(
          `UPDATE sales_orders
           SET status = $1,
               actual_delivery_date = CASE WHEN $2 THEN CURRENT_DATE ELSE actual_delivery_date END,
               updated_at = NOW()
           WHERE id = $3`,
          [isDelivered ? 'delivered' : 'dispatched', isDelivered, d.sales_order_id]
        );

        await createNotification(
          {
            roleTarget: 'customer',
            title: `Shipment ${d.dispatch_number} ${status.toUpperCase()}`,
            message: `Courier: ${courierName || d.courier_name || 'Assigned'} | Tracking: ${trackingNumber || d.tracking_number || 'Pending'}`,
            type: 'info',
            entityType: 'dispatch',
            entityId: d.id,
          },
          client
        );
      }
      return upd.rows[0];
    });

    res.json({ success: true, data: updated });
  })
);

module.exports = router;
