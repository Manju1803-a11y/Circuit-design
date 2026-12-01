const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody, parsePagination } = require('../middleware/validate');
const { generateDocNumber } = require('../services/sequenceService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const customerSchema = z.object({
  companyName: z.string().min(2),
  contactPerson: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  gstin: z.string().optional().nullable(),
  billingAddress: z.string().optional().nullable(),
  shippingAddress: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  country: z.string().optional().default('India'),
  creditLimit: z.coerce.number().nonnegative().optional().default(500000),
  paymentTerms: z.string().optional().default('Net 30'),
  industry: z.string().optional().nullable(),
  contactsJson: z.array(z.any()).optional().default([]),
});

const commSchema = z.object({
  channel: z.string().default('email'),
  subject: z.string().min(2),
  notes: z.string().min(2),
  followUpDate: z.string().optional().nullable(),
});

router.get(
  '/',
  requirePermissions('customers.read'),
  asyncHandler(async (req, res) => {
    const { limit, offset, search } = parsePagination(req.query);
    const params = [];
    let where = 'WHERE 1=1';
    if (search) {
      params.push(`%${search}%`);
      where += ` AND (company_name ILIKE $${params.length} OR contact_person ILIKE $${params.length} OR customer_code ILIKE $${params.length} OR email ILIKE $${params.length})`;
    }
    params.push(limit, offset);
    const list = await query(
      `SELECT c.*,
        (SELECT COUNT(*)::int FROM sales_orders so WHERE so.customer_id = c.id) AS total_orders
       FROM customers c
       ${where}
       ORDER BY c.id DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    const total = await query('SELECT COUNT(*)::int AS count FROM customers');
    res.json({ success: true, data: list.rows, total: total.rows[0].count });
  })
);

router.get(
  '/:id',
  requirePermissions('customers.read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const custRes = await query('SELECT * FROM customers WHERE id = $1', [id]);
    if (custRes.rows.length === 0) throw new AppError(404, 'Customer not found');

    const [orders, comms, enquiries, invoices] = await Promise.all([
      query('SELECT * FROM sales_orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 20', [id]),
      query(
        `SELECT cc.*, u.full_name AS logged_by
         FROM customer_communications cc
         LEFT JOIN users u ON u.id = cc.user_id
         WHERE cc.customer_id = $1 ORDER BY cc.created_at DESC`,
        [id]
      ),
      query('SELECT * FROM enquiries WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 20', [id]),
      query('SELECT * FROM invoices WHERE customer_id = $1 ORDER BY issued_at DESC LIMIT 20', [id]),
    ]);

    res.json({
      success: true,
      data: {
        ...custRes.rows[0],
        orders: orders.rows,
        communications: comms.rows,
        enquiries: enquiries.rows,
        invoices: invoices.rows,
      },
    });
  })
);

router.post(
  '/',
  requirePermissions('customers.write'),
  validateBody(customerSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const countRes = await query('SELECT COUNT(*)::int AS cnt FROM customers');
    const customerCode = `CUST-${String(countRes.rows[0].cnt + 1).padStart(3, '0')}`;
    const created = await query(
      `INSERT INTO customers (
        customer_code, company_name, contact_person, email, phone, gstin,
        billing_address, shipping_address, city, state, country, credit_limit,
        payment_terms, industry, contacts_json
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [
        customerCode, b.companyName, b.contactPerson, b.email, b.phone || null, b.gstin || null,
        b.billingAddress || null, b.shippingAddress || b.billingAddress || null,
        b.city || null, b.state || null, b.country, b.creditLimit, b.paymentTerms, b.industry || null,
        JSON.stringify(b.contactsJson || []),
      ]
    );
    await recordAuditLog({
      userId: req.user.id,
      action: 'CUSTOMER_CREATED',
      entityType: 'customer',
      entityId: created.rows[0].id,
      newValues: { customerCode, companyName: b.companyName },
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, data: created.rows[0] });
  })
);

router.put(
  '/:id',
  requirePermissions('customers.write'),
  validateBody(customerSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body;
    const upd = await query(
      `UPDATE customers
       SET company_name = COALESCE($1, company_name),
           contact_person = COALESCE($2, contact_person),
           email = COALESCE($3, email),
           phone = COALESCE($4, phone),
           gstin = COALESCE($5, gstin),
           billing_address = COALESCE($6, billing_address),
           shipping_address = COALESCE($7, shipping_address),
           city = COALESCE($8, city),
           state = COALESCE($9, state),
           credit_limit = COALESCE($10, credit_limit),
           payment_terms = COALESCE($11, payment_terms),
           industry = COALESCE($12, industry),
           updated_at = NOW()
       WHERE id = $13
       RETURNING *`,
      [
        b.companyName, b.contactPerson, b.email, b.phone, b.gstin,
        b.billingAddress, b.shippingAddress, b.city, b.state,
        b.creditLimit, b.paymentTerms, b.industry, id,
      ]
    );
    if (upd.rows.length === 0) throw new AppError(404, 'Customer not found');
    res.json({ success: true, data: upd.rows[0] });
  })
);

router.post(
  '/:id/communications',
  requirePermissions('customers.write'),
  validateBody(commSchema),
  asyncHandler(async (req, res) => {
    const customerId = Number(req.params.id);
    const { channel, subject, notes, followUpDate } = req.body;
    const created = await query(
      `INSERT INTO customer_communications (customer_id, user_id, channel, subject, notes, follow_up_date)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [customerId, req.user.id, channel, subject, notes, followUpDate || null]
    );
    res.status(201).json({ success: true, data: created.rows[0] });
  })
);

router.delete(
  '/:id',
  requirePermissions('customers.write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const upd = await query(`UPDATE customers SET status = 'inactive', updated_at = NOW() WHERE id = $1 RETURNING *`, [id]);
    if (upd.rows.length === 0) throw new AppError(404, 'Customer not found');
    res.json({ success: true, data: upd.rows[0] });
  })
);

module.exports = router;
