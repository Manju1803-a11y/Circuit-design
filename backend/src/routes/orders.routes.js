const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody, parsePagination } = require('../middleware/validate');
const { generateDocNumber } = require('../services/sequenceService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const reviseOrderSchema = z.object({
  quantity: z.coerce.number().int().positive().optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  promisedDeliveryDate: z.string().optional(),
  notes: z.string().optional(),
  changeSummary: z.string().min(3),
});

router.get(
  '/',
  requirePermissions('orders.read'),
  asyncHandler(async (req, res) => {
    const { limit, offset, search } = parsePagination(req.query);
    const params = [];
    let where = 'WHERE 1=1';

    if (req.user.roleSlug === 'customer' && req.user.customerId) {
      params.push(req.user.customerId);
      where += ` AND so.customer_id = $${params.length}`;
    }
    if (req.query.status) {
      params.push(req.query.status);
      where += ` AND so.status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      where += ` AND (so.order_number ILIKE $${params.length} OR so.customer_po_number ILIKE $${params.length} OR c.company_name ILIKE $${params.length})`;
    }

    params.push(limit, offset);
    const list = await query(
      `SELECT so.*, c.company_name AS customer_name, q.quotation_number,
        (SELECT pj.job_number FROM production_jobs pj WHERE pj.sales_order_id = so.id LIMIT 1) AS job_number,
        (SELECT pj.current_stage FROM production_jobs pj WHERE pj.sales_order_id = so.id LIMIT 1) AS current_stage
       FROM sales_orders so
       JOIN customers c ON c.id = so.customer_id
       LEFT JOIN quotations q ON q.id = so.quotation_id
       ${where}
       ORDER BY so.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ success: true, data: list.rows });
  })
);

router.get(
  '/purchase-orders',
  requirePermissions('orders.read'),
  asyncHandler(async (_req, res) => {
    const pos = await query(
      `SELECT po.*, c.company_name AS customer_name, s.company_name AS supplier_name, so.order_number
       FROM purchase_orders po
       LEFT JOIN customers c ON c.id = po.customer_id
       LEFT JOIN suppliers s ON s.id = po.supplier_id
       LEFT JOIN sales_orders so ON so.id = po.sales_order_id
       ORDER BY po.created_at DESC`
    );
    res.json({ success: true, data: pos.rows });
  })
);

router.post(
  '/purchase-orders',
  requirePermissions('orders.write'),
  asyncHandler(async (req, res) => {
    const { poType = 'vendor', customerId = null, supplierId = null, salesOrderId = null, totalAmount = 0, expectedDate = null, notes = null } = req.body;
    const poNumber = await generateDocNumber('purchase_orders', 'po_number', 'PO');
    const created = await query(
      `INSERT INTO purchase_orders (po_number, po_type, customer_id, supplier_id, sales_order_id, total_amount, expected_date, notes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [poNumber, poType, customerId, supplierId, salesOrderId, totalAmount, expectedDate, notes, req.user.id]
    );
    res.status(201).json({ success: true, data: created.rows[0] });
  })
);

router.get(
  '/:id',
  requirePermissions('orders.read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const soRes = await query(
      `SELECT so.*, c.company_name AS customer_name, c.email AS customer_email, c.gstin AS customer_gstin
       FROM sales_orders so
       JOIN customers c ON c.id = so.customer_id
       WHERE so.id = $1`,
      [id]
    );
    if (soRes.rows.length === 0) throw new AppError(404, 'Sales order not found');
    const order = soRes.rows[0];
    if (req.user.roleSlug === 'customer' && order.customer_id !== req.user.customerId) {
      throw new AppError(403, 'Access denied');
    }

    const [items, revisions, jobs, files, dispatches, invoices] = await Promise.all([
      query('SELECT * FROM order_items WHERE sales_order_id = $1', [id]),
      query(
        `SELECT r.*, u.full_name AS changed_by_name
         FROM order_revisions r LEFT JOIN users u ON u.id = r.changed_by
         WHERE r.sales_order_id = $1 ORDER BY r.revision_number DESC`,
        [id]
      ),
      query('SELECT * FROM production_jobs WHERE sales_order_id = $1', [id]),
      query('SELECT * FROM engineering_files WHERE sales_order_id = $1 ORDER BY created_at DESC', [id]),
      query('SELECT * FROM dispatches WHERE sales_order_id = $1', [id]),
      query('SELECT * FROM invoices WHERE sales_order_id = $1', [id]),
    ]);

    res.json({
      success: true,
      data: {
        ...order,
        items: items.rows,
        revisions: revisions.rows,
        productionJobs: jobs.rows,
        engineeringFiles: files.rows,
        dispatches: dispatches.rows,
        invoices: invoices.rows,
      },
    });
  })
);

router.post(
  '/:id/revise',
  requirePermissions('orders.write'),
  validateBody(reviseOrderSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { quantity, priority, promisedDeliveryDate, notes, changeSummary } = req.body;

    const revised = await withTransaction(async (client) => {
      const existingRes = await client.query('SELECT * FROM sales_orders WHERE id = $1 FOR UPDATE', [id]);
      if (existingRes.rows.length === 0) throw new AppError(404, 'Sales order not found');
      const existing = existingRes.rows[0];

      const nextRev = Number(existing.revision) + 1;
      const upd = await client.query(
        `UPDATE sales_orders
         SET quantity = COALESCE($1, quantity),
             priority = COALESCE($2, priority),
             promised_delivery_date = COALESCE($3, promised_delivery_date),
             notes = COALESCE($4, notes),
             revision = $5,
             updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [quantity, priority, promisedDeliveryDate, notes, nextRev, id]
      );

      await client.query(
        `INSERT INTO order_revisions (sales_order_id, revision_number, changed_by, change_summary, previous_snapshot)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, nextRev, req.user.id, changeSummary, JSON.stringify(existing)]
      );

      await recordAuditLog(
        {
          userId: req.user.id,
          action: 'ORDER_REVISED',
          entityType: 'sales_order',
          entityId: id,
          newValues: { revision: nextRev, changeSummary },
          ipAddress: req.ip,
        },
        client
      );
      return upd.rows[0];
    });

    res.json({ success: true, data: revised });
  })
);

module.exports = router;
