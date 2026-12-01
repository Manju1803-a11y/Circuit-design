const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody, parsePagination } = require('../middleware/validate');
const { generateDocNumber } = require('../services/sequenceService');
const { calculateQuotationPricing } = require('../services/quotationCalcService');
const { approveQuotationAndCreateOrder } = require('../services/workflowService');
const { generateQuotationPdfBuffer } = require('../services/pdfService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

const quotationSchema = z.object({
  enquiryId: z.coerce.number().int().positive().optional().nullable(),
  customerId: z.coerce.number().int().positive(),
  layerCount: z.coerce.number().int().min(1).max(32).default(2),
  boardLengthMm: z.coerce.number().positive().default(100),
  boardWidthMm: z.coerce.number().positive().default(100),
  quantity: z.coerce.number().int().positive(),
  material: z.string().default('FR-4'),
  surfaceFinish: z.string().default('HASL'),
  assemblyRequired: z.boolean().default(false),
  componentCount: z.coerce.number().int().nonnegative().default(0),
  testingRequired: z.string().default('E-Test'),
  discountPercent: z.coerce.number().min(0).max(50).default(0),
  gstRate: z.coerce.number().min(0).max(28).default(18),
  assemblyCost: z.coerce.number().nonnegative().optional().nullable(),
  testingCharges: z.coerce.number().nonnegative().optional().nullable(),
  toolingNreCost: z.coerce.number().nonnegative().optional().nullable(),
  validDays: z.coerce.number().int().positive().default(30),
  termsAndConditions: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.post(
  '/calculate',
  requirePermissions('quotations.read'),
  asyncHandler(async (req, res) => {
    const result = calculateQuotationPricing(req.body || {});
    res.json({ success: true, data: result });
  })
);

router.get(
  '/',
  requirePermissions('quotations.read'),
  asyncHandler(async (req, res) => {
    const { limit, offset, search } = parsePagination(req.query);
    const params = [];
    let where = 'WHERE 1=1';

    if (req.user.roleSlug === 'customer' && req.user.customerId) {
      params.push(req.user.customerId);
      where += ` AND q.customer_id = $${params.length}`;
    }
    if (req.query.status) {
      params.push(req.query.status);
      where += ` AND q.status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      where += ` AND (q.quotation_number ILIKE $${params.length} OR c.company_name ILIKE $${params.length})`;
    }

    params.push(limit, offset);
    const list = await query(
      `SELECT q.*, c.company_name AS customer_name, c.email AS customer_email, e.enquiry_number
       FROM quotations q
       JOIN customers c ON c.id = q.customer_id
       LEFT JOIN enquiries e ON e.id = q.enquiry_id
       ${where}
       ORDER BY q.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/',
  requirePermissions('quotations.write'),
  validateBody(quotationSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const calc = calculateQuotationPricing({
      layerCount: b.layerCount,
      boardLengthMm: b.boardLengthMm,
      boardWidthMm: b.boardWidthMm,
      quantity: b.quantity,
      material: b.material,
      surfaceFinish: b.surfaceFinish,
      assemblyRequired: b.assemblyRequired,
      componentCount: b.componentCount,
      testingRequired: b.testingRequired,
      discountPercent: b.discountPercent,
      gstRate: b.gstRate,
      manualAssemblyCost: b.assemblyCost,
      manualTestingCharges: b.testingCharges,
      manualToolingCost: b.toolingNreCost,
    });

    const created = await withTransaction(async (client) => {
      const quotationNumber = await generateDocNumber('quotations', 'quotation_number', 'QT', client);
      const validUntil = new Date();
      validUntil.setDate(validUntil.getDate() + b.validDays);

      const qtRes = await client.query(
        `INSERT INTO quotations (
          quotation_number, enquiry_id, customer_id, created_by, valid_until,
          layer_count, board_length_mm, board_width_mm, quantity, material, surface_finish, assembly_required,
          fabrication_cost, assembly_cost, testing_charges, tooling_nre_cost,
          discount_percent, discount_amount, subtotal, gst_rate, gst_amount, total_amount,
          lead_time_days, status, terms_and_conditions, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,'sent',$24,$25)
        RETURNING *`,
        [
          quotationNumber, b.enquiryId || null, b.customerId, req.user.id, validUntil.toISOString().slice(0, 10),
          b.layerCount, b.boardLengthMm, b.boardWidthMm, b.quantity, b.material, b.surfaceFinish, b.assemblyRequired,
          calc.fabricationCost, calc.assemblyCost, calc.testingCharges, calc.toolingNreCost,
          calc.discountPercent, calc.discountAmount, calc.subtotal, calc.gstRate, calc.gstAmount, calc.totalAmount,
          calc.leadTimeDays, b.termsAndConditions || null, b.notes || null,
        ]
      );
      return qtRes.rows[0];
    });

    res.status(201).json({ success: true, data: created });
  })
);

router.post(
  '/:id/approve',
  requirePermissions('quotations.approve'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (req.user.roleSlug === 'customer') {
      const ownCheck = await query('SELECT customer_id FROM quotations WHERE id = $1', [id]);
      if (ownCheck.rows.length === 0) throw new AppError(404, 'Quotation not found');
      if (ownCheck.rows[0].customer_id !== req.user.customerId) {
        throw new AppError(403, 'You can only approve your own company quotations');
      }
    }

    const result = await approveQuotationAndCreateOrder({
      quotationId: id,
      userId: req.user.id,
      customerPoNumber: req.body?.customerPoNumber || null,
      priority: req.body?.priority || 'normal',
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Quotation approved. Sales Order, Production Job, Stages, and Material Reservations generated.',
      data: result,
    });
  })
);

router.post(
  '/:id/reject',
  requirePermissions('quotations.approve'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const upd = await query(
      `UPDATE quotations SET status = 'rejected', notes = COALESCE($1, notes), updated_at = NOW() WHERE id = $2 RETURNING *`,
      [req.body?.reason || 'Rejected', id]
    );
    if (upd.rows.length === 0) throw new AppError(404, 'Quotation not found');
    res.json({ success: true, data: upd.rows[0] });
  })
);

router.get(
  '/:id/pdf',
  requirePermissions('quotations.read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const qRes = await query('SELECT * FROM quotations WHERE id = $1', [id]);
    if (qRes.rows.length === 0) throw new AppError(404, 'Quotation not found');
    const q = qRes.rows[0];
    if (req.user.roleSlug === 'customer' && q.customer_id !== req.user.customerId) {
      throw new AppError(403, 'Access denied');
    }

    const [custRes, itemsRes] = await Promise.all([
      query('SELECT * FROM customers WHERE id = $1', [q.customer_id]),
      query('SELECT * FROM quotation_items WHERE quotation_id = $1', [id]),
    ]);

    const buffer = await generateQuotationPdfBuffer(q, custRes.rows[0], itemsRes.rows);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${q.quotation_number}.pdf"`);
    res.send(buffer);
  })
);

module.exports = router;
