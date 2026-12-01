const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody, parsePagination } = require('../middleware/validate');
const { generateDocNumber } = require('../services/sequenceService');
const { createNotification } = require('../services/notificationService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

const itemSchema = z.object({
  sku: z.string().min(2),
  name: z.string().min(2),
  category: z.string().min(2),
  unit: z.string().default('pcs'),
  currentStock: z.coerce.number().nonnegative().default(0),
  minimumStock: z.coerce.number().nonnegative().default(10),
  reorderQuantity: z.coerce.number().nonnegative().default(50),
  unitCost: z.coerce.number().nonnegative().default(0),
  warehouseLocation: z.string().default('Main Store'),
  supplierId: z.coerce.number().int().positive().optional().nullable(),
});

const txSchema = z.object({
  inventoryItemId: z.coerce.number().int().positive(),
  batchId: z.coerce.number().int().positive().optional().nullable(),
  transactionType: z.enum(['stock_in', 'stock_out', 'reserve', 'release', 'adjustment', 'wastage']),
  quantity: z.coerce.number().positive(),
  lotNumber: z.string().optional(),
  referenceType: z.string().optional().nullable(),
  referenceId: z.coerce.number().int().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.get(
  '/items',
  requirePermissions('inventory.read'),
  asyncHandler(async (req, res) => {
    const { limit, offset, search } = parsePagination(req.query);
    const params = [];
    let where = 'WHERE ii.is_active = TRUE';
    if (req.query.category) {
      params.push(req.query.category);
      where += ` AND ii.category = $${params.length}`;
    }
    if (req.query.lowStock === 'true') {
      where += ` AND (ii.current_stock - ii.reserved_stock) <= ii.minimum_stock`;
    }
    if (search) {
      params.push(`%${search}%`);
      where += ` AND (ii.sku ILIKE $${params.length} OR ii.name ILIKE $${params.length})`;
    }

    params.push(limit, offset);
    const items = await query(
      `SELECT ii.*, s.company_name AS supplier_name,
              (ii.current_stock - ii.reserved_stock) AS available_stock,
              (ii.current_stock * ii.unit_cost)::numeric(14,2) AS stock_value
       FROM inventory_items ii
       LEFT JOIN suppliers s ON s.id = ii.supplier_id
       ${where}
       ORDER BY (ii.current_stock - ii.reserved_stock <= ii.minimum_stock) DESC, ii.id ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const valuationRes = await query(
      `SELECT COALESCE(SUM(current_stock * unit_cost), 0)::numeric(14,2) AS total_valuation,
              COUNT(*) FILTER (WHERE (current_stock - reserved_stock) <= minimum_stock)::int AS low_stock_count
       FROM inventory_items WHERE is_active = TRUE`
    );

    res.json({
      success: true,
      data: items.rows,
      summary: valuationRes.rows[0],
    });
  })
);

router.post(
  '/items',
  requirePermissions('inventory.write'),
  validateBody(itemSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const created = await query(
      `INSERT INTO inventory_items (
        sku, name, category, unit, current_stock, minimum_stock, reorder_quantity,
        unit_cost, warehouse_location, supplier_id
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [b.sku, b.name, b.category, b.unit, b.currentStock, b.minimumStock, b.reorderQuantity, b.unitCost, b.warehouseLocation, b.supplierId || null]
    );
    res.status(201).json({ success: true, data: created.rows[0] });
  })
);

router.post(
  '/transactions',
  requirePermissions('inventory.write'),
  validateBody(txSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const result = await withTransaction(async (client) => {
      const itemRes = await client.query('SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE', [b.inventoryItemId]);
      if (itemRes.rows.length === 0) throw new AppError(404, 'Inventory item not found');
      const item = itemRes.rows[0];

      let nextCurrent = Number(item.current_stock);
      let nextReserved = Number(item.reserved_stock);

      if (b.transactionType === 'stock_in') {
        nextCurrent += b.quantity;
        const batchNumber = `MB-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
        await client.query(
          `INSERT INTO material_batches (batch_number, lot_number, inventory_item_id, supplier_id, received_qty, remaining_qty, unit_cost)
           VALUES ($1,$2,$3,$4,$5,$5,$6)`,
          [batchNumber, b.lotNumber || batchNumber, item.id, item.supplier_id, b.quantity, item.unit_cost]
        );
      } else if (b.transactionType === 'stock_out' || b.transactionType === 'wastage') {
        if (nextCurrent < b.quantity) {
          throw new AppError(400, `Insufficient stock for ${item.name}. Available: ${nextCurrent}`);
        }
        nextCurrent -= b.quantity;
      } else if (b.transactionType === 'reserve') {
        if (nextCurrent - nextReserved < b.quantity) {
          throw new AppError(400, 'Insufficient unreserved stock to reserve');
        }
        nextReserved += b.quantity;
      } else if (b.transactionType === 'release') {
        nextReserved = Math.max(0, nextReserved - b.quantity);
      } else if (b.transactionType === 'adjustment') {
        nextCurrent = b.quantity;
      }

      await client.query(
        `UPDATE inventory_items SET current_stock = $1, reserved_stock = $2, updated_at = NOW() WHERE id = $3`,
        [nextCurrent, nextReserved, item.id]
      );

      const txRes = await client.query(
        `INSERT INTO inventory_transactions (
          inventory_item_id, batch_id, transaction_type, quantity, unit_cost,
          reference_type, reference_id, performed_by, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [item.id, b.batchId || null, b.transactionType, b.quantity, item.unit_cost, b.referenceType || null, b.referenceId || null, req.user.id, b.notes || null]
      );

      if (nextCurrent - nextReserved <= Number(item.minimum_stock)) {
        await createNotification(
          {
            roleTarget: 'inventory_manager',
            title: `Low Stock Alert: ${item.sku}`,
            message: `${item.name} available stock (${nextCurrent - nextReserved} ${item.unit}) is at or below minimum (${item.minimum_stock}).`,
            type: 'warning',
            entityType: 'inventory_item',
            entityId: item.id,
          },
          client
        );
      }

      return txRes.rows[0];
    });
    res.status(201).json({ success: true, data: result });
  })
);

router.get(
  '/transactions',
  requirePermissions('inventory.read'),
  asyncHandler(async (_req, res) => {
    const list = await query(
      `SELECT it.*, ii.sku, ii.name AS item_name, u.full_name AS performed_by_name
       FROM inventory_transactions it
       JOIN inventory_items ii ON ii.id = it.inventory_item_id
       LEFT JOIN users u ON u.id = it.performed_by
       ORDER BY it.created_at DESC LIMIT 100`
    );
    res.json({ success: true, data: list.rows });
  })
);

router.get(
  '/batches',
  requirePermissions('inventory.read'),
  asyncHandler(async (_req, res) => {
    const list = await query(
      `SELECT mb.*, ii.sku, ii.name AS item_name, s.company_name AS supplier_name
       FROM material_batches mb
       JOIN inventory_items ii ON ii.id = mb.inventory_item_id
       LEFT JOIN suppliers s ON s.id = mb.supplier_id
       ORDER BY mb.received_at DESC`
    );
    res.json({ success: true, data: list.rows });
  })
);

router.get(
  '/suppliers',
  requirePermissions('inventory.read'),
  asyncHandler(async (_req, res) => {
    const list = await query('SELECT * FROM suppliers ORDER BY id DESC');
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/suppliers',
  requirePermissions('inventory.write'),
  asyncHandler(async (req, res) => {
    const { companyName, contactPerson, email, phone, gstin, address, category, leadTimeDays = 7 } = req.body;
    const countRes = await query('SELECT COUNT(*)::int AS cnt FROM suppliers');
    const code = `SUP-${String(countRes.rows[0].cnt + 1).padStart(3, '0')}`;
    const ins = await query(
      `INSERT INTO suppliers (supplier_code, company_name, contact_person, email, phone, gstin, address, category, lead_time_days)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [code, companyName, contactPerson, email, phone, gstin, address, category, leadTimeDays]
    );
    res.status(201).json({ success: true, data: ins.rows[0] });
  })
);

router.get(
  '/purchase-requests',
  requirePermissions('inventory.read'),
  asyncHandler(async (_req, res) => {
    const prs = await query(
      `SELECT pr.*, ii.sku, ii.name AS item_name, s.company_name AS supplier_name, u.full_name AS requested_by_name
       FROM purchase_requests pr
       JOIN inventory_items ii ON ii.id = pr.inventory_item_id
       LEFT JOIN suppliers s ON s.id = pr.supplier_id
       LEFT JOIN users u ON u.id = pr.requested_by
       ORDER BY pr.created_at DESC`
    );
    res.json({ success: true, data: prs.rows });
  })
);

router.post(
  '/purchase-requests',
  requirePermissions('inventory.write'),
  asyncHandler(async (req, res) => {
    const { inventoryItemId, supplierId = null, requestedQty, neededBy = null, notes = null } = req.body;
    const itemRes = await query('SELECT unit_cost FROM inventory_items WHERE id = $1', [inventoryItemId]);
    if (itemRes.rows.length === 0) throw new AppError(404, 'Inventory item not found');
    const prNumber = await generateDocNumber('purchase_requests', 'pr_number', 'PR');
    const estCost = Number(itemRes.rows[0].unit_cost) * Number(requestedQty);
    const ins = await query(
      `INSERT INTO purchase_requests (pr_number, inventory_item_id, supplier_id, requested_qty, estimated_cost, needed_by, requested_by, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [prNumber, inventoryItemId, supplierId, requestedQty, estCost, neededBy, req.user.id, notes]
    );
    res.status(201).json({ success: true, data: ins.rows[0] });
  })
);

router.patch(
  '/purchase-requests/:id/status',
  requirePermissions('inventory.write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;
    const upd = await query(
      `UPDATE purchase_requests SET status = $1, approved_by = $2, updated_at = NOW() WHERE id = $3 RETURNING *`,
      [status, req.user.id, id]
    );
    if (upd.rows.length === 0) throw new AppError(404, 'Purchase request not found');
    res.json({ success: true, data: upd.rows[0] });
  })
);

module.exports = router;
