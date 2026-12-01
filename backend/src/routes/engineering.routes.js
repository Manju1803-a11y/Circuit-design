const express = require('express');
const fs = require('fs');
const path = require('path');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { upload } = require('../middleware/upload');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

router.get(
  '/files',
  requirePermissions('engineering.read'),
  asyncHandler(async (req, res) => {
    const params = [];
    let where = 'WHERE 1=1';
    if (req.query.salesOrderId) {
      params.push(Number(req.query.salesOrderId));
      where += ` AND ef.sales_order_id = $${params.length}`;
    }
    if (req.user.roleSlug === 'customer' && req.user.customerId) {
      params.push(req.user.customerId);
      where += ` AND so.customer_id = $${params.length}`;
    }
    const files = await query(
      `SELECT ef.*, so.order_number, u.full_name AS uploaded_by_name, ap.full_name AS approved_by_name
       FROM engineering_files ef
       LEFT JOIN sales_orders so ON so.id = ef.sales_order_id
       LEFT JOIN users u ON u.id = ef.uploaded_by
       LEFT JOIN users ap ON ap.id = ef.approved_by
       ${where}
       ORDER BY ef.created_at DESC`,
      params
    );
    res.json({ success: true, data: files.rows });
  })
);

router.post(
  '/files',
  requirePermissions('engineering.write'),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const { salesOrderId, enquiryId, fileCategory = 'gerber', engineeringNotes = '', pcbSpecs = '{}', layerType = 'archive' } = req.body;
    if (!req.file) {
      throw new AppError(400, 'File upload is required');
    }

    const parsedSpecs = typeof pcbSpecs === 'string' ? JSON.parse(pcbSpecs || '{}') : pcbSpecs;

    const record = await withTransaction(async (client) => {
      const verRes = await client.query(
        `SELECT COALESCE(MAX(version), 0)::int AS max_ver
         FROM engineering_files
         WHERE sales_order_id IS NOT DISTINCT FROM $1 AND file_category = $2`,
        [salesOrderId ? Number(salesOrderId) : null, fileCategory]
      );
      const nextVer = verRes.rows[0].max_ver + 1;

      const ins = await client.query(
        `INSERT INTO engineering_files (
          sales_order_id, enquiry_id, uploaded_by, file_category, file_name, original_name,
          file_path, mime_type, file_size_bytes, version, pcb_specs, engineering_notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        RETURNING *`,
        [
          salesOrderId ? Number(salesOrderId) : null,
          enquiryId ? Number(enquiryId) : null,
          req.user.id,
          fileCategory,
          req.file.filename,
          req.file.originalname,
          req.file.path,
          req.file.mimetype,
          req.file.size,
          nextVer,
          JSON.stringify(parsedSpecs),
          engineeringNotes,
        ]
      );
      const ef = ins.rows[0];

      if (fileCategory === 'gerber' || fileCategory === 'drill' || fileCategory === 'zip') {
        await client.query(
          `INSERT INTO gerber_files (engineering_file_id, sales_order_id, layer_type)
           VALUES ($1, $2, $3)`,
          [ef.id, salesOrderId ? Number(salesOrderId) : null, layerType]
        );
      }

      await recordAuditLog(
        {
          userId: req.user.id,
          action: 'ENGINEERING_FILE_UPLOADED',
          entityType: 'engineering_file',
          entityId: ef.id,
          newValues: { fileName: req.file.originalname, category: fileCategory, version: nextVer },
          ipAddress: req.ip,
        },
        client
      );
      return ef;
    });

    res.status(201).json({ success: true, data: record });
  })
);

router.patch(
  '/files/:id/approve',
  requirePermissions('engineering.write'),
  asyncHandler(async (req, res) => {
    if (req.user.roleSlug === 'customer') {
      throw new AppError(403, 'Only internal engineering staff can approve DFM');
    }
    const id = Number(req.params.id);
    const { approvalStatus = 'approved', dfmChecklist, engineeringNotes } = req.body;
    const upd = await query(
      `UPDATE engineering_files
       SET approval_status = $1,
           dfm_checklist = COALESCE($2, dfm_checklist),
           engineering_notes = COALESCE($3, engineering_notes),
           approved_by = $4,
           approved_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [
        approvalStatus,
        dfmChecklist ? JSON.stringify(dfmChecklist) : null,
        engineeringNotes || null,
        req.user.id,
        id,
      ]
    );
    if (upd.rows.length === 0) throw new AppError(404, 'Engineering file not found');
    res.json({ success: true, data: upd.rows[0] });
  })
);

router.get(
  '/files/:id/download',
  requirePermissions('engineering.read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const fileRes = await query('SELECT * FROM engineering_files WHERE id = $1', [id]);
    if (fileRes.rows.length === 0) throw new AppError(404, 'File not found');
    const record = fileRes.rows[0];
    const resolved = path.resolve(record.file_path);
    if (!fs.existsSync(resolved)) {
      throw new AppError(404, 'Physical file does not exist on server storage (demo metadata record)');
    }
    res.download(resolved, record.original_name);
  })
);

router.get(
  '/bom',
  requirePermissions('engineering.read'),
  asyncHandler(async (req, res) => {
    const params = [];
    let where = '';
    if (req.query.salesOrderId) {
      params.push(Number(req.query.salesOrderId));
      where = `WHERE b.sales_order_id = $1`;
    }
    const items = await query(
      `SELECT b.*, so.order_number, ii.sku, ii.current_stock
       FROM bom_items b
       JOIN sales_orders so ON so.id = b.sales_order_id
       LEFT JOIN inventory_items ii ON ii.id = b.inventory_item_id
       ${where}
       ORDER BY b.id DESC`,
      params
    );
    res.json({ success: true, data: items.rows });
  })
);

router.post(
  '/bom',
  requirePermissions('engineering.write'),
  asyncHandler(async (req, res) => {
    const {
      salesOrderId, engineeringFileId = null, inventoryItemId = null,
      designator, partNumber, manufacturer = '', packageType = '',
      description = '', quantityPerBoard = 1, placementSide = 'TOP', mountType = 'SMT',
    } = req.body;
    const ins = await query(
      `INSERT INTO bom_items (
        sales_order_id, engineering_file_id, inventory_item_id, designator, part_number,
        manufacturer, package_type, description, quantity_per_board, placement_side, mount_type
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        Number(salesOrderId), engineeringFileId, inventoryItemId, designator, partNumber,
        manufacturer, packageType, description, Number(quantityPerBoard), placementSide, mountType,
      ]
    );
    res.status(201).json({ success: true, data: ins.rows[0] });
  })
);

module.exports = router;
