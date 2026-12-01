const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody, parsePagination } = require('../middleware/validate');
const { generateDocNumber } = require('../services/sequenceService');
const { calculateQuotationPricing } = require('../services/quotationCalcService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const enquirySchema = z.object({
  customerId: z.coerce.number().int().positive().optional(),
  projectName: z.string().min(2),
  pcbType: z.string().default('Multilayer'),
  layerCount: z.coerce.number().int().min(1).max(32).default(2),
  boardLengthMm: z.coerce.number().positive().default(100),
  boardWidthMm: z.coerce.number().positive().default(100),
  quantity: z.coerce.number().int().positive(),
  material: z.string().default('FR-4'),
  surfaceFinish: z.string().default('HASL'),
  solderMaskColor: z.string().default('Green'),
  silkscreenColor: z.string().default('White'),
  boardThicknessMm: z.coerce.number().positive().default(1.6),
  copperWeightOz: z.coerce.number().positive().default(1.0),
  assemblyRequired: z.boolean().default(false),
  assemblyType: z.string().default('None'),
  componentCount: z.coerce.number().int().nonnegative().default(0),
  testingRequired: z.string().default('E-Test'),
  orderTier: z.enum(['prototype', 'small_batch', 'mass_production']).default('prototype'),
  targetDeliveryDate: z.string().optional().nullable(),
  followUpDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.get(
  '/',
  requirePermissions('enquiries.read'),
  asyncHandler(async (req, res) => {
    const { limit, offset, search } = parsePagination(req.query);
    const params = [];
    let where = 'WHERE 1=1';

    if (req.user.roleSlug === 'customer' && req.user.customerId) {
      params.push(req.user.customerId);
      where += ` AND e.customer_id = $${params.length}`;
    }
    if (req.query.status) {
      params.push(req.query.status);
      where += ` AND e.status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      where += ` AND (e.enquiry_number ILIKE $${params.length} OR e.project_name ILIKE $${params.length} OR c.company_name ILIKE $${params.length})`;
    }

    params.push(limit, offset);
    const list = await query(
      `SELECT e.*, c.company_name AS customer_name, u.full_name AS assigned_name
       FROM enquiries e
       JOIN customers c ON c.id = e.customer_id
       LEFT JOIN users u ON u.id = e.assigned_to
       ${where}
       ORDER BY e.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/',
  requirePermissions('enquiries.write'),
  validateBody(enquirySchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const resolvedCustomerId =
      req.user.roleSlug === 'customer' ? req.user.customerId : b.customerId;
    if (!resolvedCustomerId) {
      throw new AppError(400, 'customerId is required');
    }

    const enquiryNumber = await generateDocNumber('enquiries', 'enquiry_number', 'ENQ');
    const created = await query(
      `INSERT INTO enquiries (
        enquiry_number, customer_id, assigned_to, project_name, pcb_type, layer_count,
        board_length_mm, board_width_mm, quantity, material, surface_finish, solder_mask_color,
        silkscreen_color, board_thickness_mm, copper_weight_oz, assembly_required, assembly_type,
        component_count, testing_required, order_tier, target_delivery_date, follow_up_date, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
      RETURNING *`,
      [
        enquiryNumber, resolvedCustomerId, req.user.id, b.projectName, b.pcbType, b.layerCount,
        b.boardLengthMm, b.boardWidthMm, b.quantity, b.material, b.surfaceFinish, b.solderMaskColor,
        b.silkscreenColor, b.boardThicknessMm, b.copperWeightOz, b.assemblyRequired, b.assemblyType,
        b.componentCount, b.testingRequired, b.orderTier, b.targetDeliveryDate || null,
        b.followUpDate || null, b.notes || null,
      ]
    );
    await recordAuditLog({
      userId: req.user.id,
      action: 'ENQUIRY_CREATED',
      entityType: 'enquiry',
      entityId: created.rows[0].id,
      newValues: { enquiryNumber, projectName: b.projectName },
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, data: created.rows[0] });
  })
);

router.put(
  '/:id',
  requirePermissions('enquiries.write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { status, followUpDate, notes } = req.body;
    const upd = await query(
      `UPDATE enquiries
       SET status = COALESCE($1, status),
           follow_up_date = COALESCE($2, follow_up_date),
           notes = COALESCE($3, notes),
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, followUpDate, notes, id]
    );
    if (upd.rows.length === 0) throw new AppError(404, 'Enquiry not found');
    res.json({ success: true, data: upd.rows[0] });
  })
);

router.post(
  '/:id/convert-to-quotation',
  requirePermissions('quotations.write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const discountPercent = Number(req.body?.discountPercent || 0);

    const quotation = await withTransaction(async (client) => {
      const enqRes = await client.query('SELECT * FROM enquiries WHERE id = $1 FOR UPDATE', [id]);
      if (enqRes.rows.length === 0) throw new AppError(404, 'Enquiry not found');
      const enq = enqRes.rows[0];

      const calc = calculateQuotationPricing({
        layerCount: enq.layer_count,
        boardLengthMm: enq.board_length_mm,
        boardWidthMm: enq.board_width_mm,
        quantity: enq.quantity,
        material: enq.material,
        surfaceFinish: enq.surface_finish,
        assemblyRequired: enq.assembly_required,
        componentCount: enq.component_count,
        testingRequired: enq.testing_required,
        discountPercent,
      });

      const quotationNumber = await generateDocNumber('quotations', 'quotation_number', 'QT', client);
      const validUntil = new Date();
      validUntil.setDate(validUntil.getDate() + 30);

      const qtRes = await client.query(
        `INSERT INTO quotations (
          quotation_number, enquiry_id, customer_id, created_by, valid_until,
          layer_count, board_length_mm, board_width_mm, quantity, material, surface_finish, assembly_required,
          fabrication_cost, assembly_cost, testing_charges, tooling_nre_cost,
          discount_percent, discount_amount, subtotal, gst_rate, gst_amount, total_amount,
          lead_time_days, status, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,'sent',$24)
        RETURNING *`,
        [
          quotationNumber, enq.id, enq.customer_id, req.user.id, validUntil.toISOString().slice(0, 10),
          enq.layer_count, enq.board_length_mm, enq.board_width_mm, enq.quantity, enq.material,
          enq.surface_finish, enq.assembly_required,
          calc.fabricationCost, calc.assemblyCost, calc.testingCharges, calc.toolingNreCost,
          calc.discountPercent, calc.discountAmount, calc.subtotal, calc.gstRate,
          calc.gstAmount, calc.totalAmount, calc.leadTimeDays,
          `Converted from enquiry ${enq.enquiry_number} (${enq.project_name})`,
        ]
      );

      await client.query(`UPDATE enquiries SET status = 'quoted', updated_at = NOW() WHERE id = $1`, [enq.id]);
      await recordAuditLog(
        {
          userId: req.user.id,
          action: 'ENQUIRY_CONVERTED_TO_QUOTATION',
          entityType: 'quotation',
          entityId: qtRes.rows[0].id,
          newValues: { enquiryNumber: enq.enquiry_number, quotationNumber },
          ipAddress: req.ip,
        },
        client
      );
      return qtRes.rows[0];
    });

    res.status(201).json({ success: true, data: quotation });
  })
);

module.exports = router;
