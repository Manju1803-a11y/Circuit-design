const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { generateDocNumber } = require('../services/sequenceService');
const { generateInvoicePdfBuffer } = require('../services/pdfService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const invoiceSchema = z.object({
  invoiceType: z.enum(['GST', 'Proforma']).default('GST'),
  salesOrderId: z.coerce.number().int().positive().optional().nullable(),
  customerId: z.coerce.number().int().positive(),
  subtotal: z.coerce.number().positive(),
  gstRate: z.coerce.number().min(0).max(28).default(18),
  isInterstate: z.boolean().default(false),
  dueDays: z.coerce.number().int().positive().default(30),
  notes: z.string().optional().nullable(),
});

const paymentSchema = z.object({
  paymentDirection: z.enum(['incoming', 'outgoing']).default('incoming'),
  invoiceId: z.coerce.number().int().positive().optional().nullable(),
  customerId: z.coerce.number().int().positive().optional().nullable(),
  supplierId: z.coerce.number().int().positive().optional().nullable(),
  amount: z.coerce.number().positive(),
  paymentMethod: z.string().default('NEFT/RTGS'),
  referenceNumber: z.string().optional().nullable(),
  paymentDate: z.string().optional(),
  notes: z.string().optional().nullable(),
});

const expenseSchema = z.object({
  category: z.string().min(2),
  description: z.string().min(2),
  amount: z.coerce.number().positive(),
  vendorName: z.string().optional().nullable(),
  expenseDate: z.string().optional(),
});

router.get(
  '/invoices',
  requirePermissions('finance.read'),
  asyncHandler(async (req, res) => {
    const params = [];
    let where = 'WHERE 1=1';
    if (req.user.roleSlug === 'customer' && req.user.customerId) {
      params.push(req.user.customerId);
      where += ` AND i.customer_id = $${params.length}`;
    }
    const list = await query(
      `SELECT i.*, c.company_name AS customer_name, c.gstin AS customer_gstin, so.order_number
       FROM invoices i
       JOIN customers c ON c.id = i.customer_id
       LEFT JOIN sales_orders so ON so.id = i.sales_order_id
       ${where}
       ORDER BY i.issued_at DESC`,
      params
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/invoices',
  requirePermissions('finance.write'),
  validateBody(invoiceSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const created = await withTransaction(async (client) => {
      const invoiceNumber = await generateDocNumber('invoices', 'invoice_number', 'INV', client);
      const gstAmt = Number(((b.subtotal * b.gstRate) / 100).toFixed(2));
      const cgst = b.isInterstate ? 0 : Number((gstAmt / 2).toFixed(2));
      const sgst = b.isInterstate ? 0 : Number((gstAmt / 2).toFixed(2));
      const igst = b.isInterstate ? gstAmt : 0;
      const total = Number((b.subtotal + gstAmt).toFixed(2));

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + b.dueDays);

      const ins = await client.query(
        `INSERT INTO invoices (
          invoice_number, invoice_type, sales_order_id, customer_id, created_by,
          subtotal, gst_rate, cgst_amount, sgst_amount, igst_amount,
          total_amount, paid_amount, balance_due, due_date, status, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0,$11,$12,'unpaid',$13) RETURNING *`,
        [
          invoiceNumber, b.invoiceType, b.salesOrderId || null, b.customerId, req.user.id,
          b.subtotal, b.gstRate, cgst, sgst, igst, total, dueDate.toISOString().slice(0, 10), b.notes || null,
        ]
      );

      if (b.invoiceType === 'GST') {
        await client.query(
          `UPDATE customers SET outstanding_balance = outstanding_balance + $1, updated_at = NOW() WHERE id = $2`,
          [total, b.customerId]
        );
      }

      await recordAuditLog(
        {
          userId: req.user.id,
          action: 'INVOICE_CREATED',
          entityType: 'invoice',
          entityId: ins.rows[0].id,
          newValues: { invoiceNumber, total },
          ipAddress: req.ip,
        },
        client
      );
      return ins.rows[0];
    });
    res.status(201).json({ success: true, data: created });
  })
);

router.get(
  '/invoices/:id/pdf',
  requirePermissions('finance.read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const invRes = await query('SELECT * FROM invoices WHERE id = $1', [id]);
    if (invRes.rows.length === 0) throw new AppError(404, 'Invoice not found');
    const invoice = invRes.rows[0];
    if (req.user.roleSlug === 'customer' && invoice.customer_id !== req.user.customerId) {
      throw new AppError(403, 'Access denied');
    }

    const [custRes, orderRes] = await Promise.all([
      query('SELECT * FROM customers WHERE id = $1', [invoice.customer_id]),
      invoice.sales_order_id ? query('SELECT * FROM sales_orders WHERE id = $1', [invoice.sales_order_id]) : Promise.resolve({ rows: [] }),
    ]);

    const buffer = await generateInvoicePdfBuffer(invoice, custRes.rows[0], orderRes.rows[0] || null);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoice_number}.pdf"`);
    res.send(buffer);
  })
);

router.get(
  '/payments',
  requirePermissions('finance.read'),
  asyncHandler(async (_req, res) => {
    const list = await query(
      `SELECT p.*, i.invoice_number, c.company_name AS customer_name, s.company_name AS supplier_name
       FROM payments p
       LEFT JOIN invoices i ON i.id = p.invoice_id
       LEFT JOIN customers c ON c.id = p.customer_id
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       ORDER BY p.created_at DESC`
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/payments',
  requirePermissions('finance.write'),
  validateBody(paymentSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const created = await withTransaction(async (client) => {
      const paymentNumber = await generateDocNumber('payments', 'payment_number', 'PAY', client);
      const ins = await client.query(
        `INSERT INTO payments (
          payment_number, payment_direction, invoice_id, customer_id, supplier_id,
          amount, payment_method, reference_number, payment_date, notes, recorded_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,COALESCE($9::date, CURRENT_DATE),$10,$11) RETURNING *`,
        [
          paymentNumber, b.paymentDirection, b.invoiceId || null, b.customerId || null,
          b.supplierId || null, b.amount, b.paymentMethod, b.referenceNumber || null,
          b.paymentDate || null, b.notes || null, req.user.id,
        ]
      );

      if (b.paymentDirection === 'incoming' && b.invoiceId) {
        const invRes = await client.query('SELECT * FROM invoices WHERE id = $1 FOR UPDATE', [b.invoiceId]);
        if (invRes.rows.length > 0) {
          const inv = invRes.rows[0];
          const newPaid = Number(inv.paid_amount) + Number(b.amount);
          const newBal = Math.max(0, Number(inv.total_amount) - newPaid);
          const nextStatus = newBal <= 0.01 ? 'paid' : 'partial';
          await client.query(
            `UPDATE invoices SET paid_amount = $1, balance_due = $2, status = $3, updated_at = NOW() WHERE id = $4`,
            [newPaid.toFixed(2), newBal.toFixed(2), nextStatus, inv.id]
          );
          await client.query(
            `UPDATE customers SET outstanding_balance = GREATEST(0, outstanding_balance - $1), updated_at = NOW() WHERE id = $2`,
            [b.amount, inv.customer_id]
          );
        }
      }
      return ins.rows[0];
    });
    res.status(201).json({ success: true, data: created });
  })
);

router.get(
  '/expenses',
  requirePermissions('finance.read'),
  asyncHandler(async (_req, res) => {
    const list = await query('SELECT * FROM expenses ORDER BY expense_date DESC, id DESC');
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/expenses',
  requirePermissions('finance.write'),
  validateBody(expenseSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const expenseNumber = await generateDocNumber('expenses', 'expense_number', 'EXP');
    const ins = await query(
      `INSERT INTO expenses (expense_number, category, description, amount, vendor_name, expense_date, recorded_by)
       VALUES ($1,$2,$3,$4,$5,COALESCE($6::date, CURRENT_DATE),$7) RETURNING *`,
      [expenseNumber, b.category, b.description, b.amount, b.vendorName || null, b.expenseDate || null, req.user.id]
    );
    res.status(201).json({ success: true, data: ins.rows[0] });
  })
);

router.get(
  '/summary',
  requirePermissions('finance.read'),
  asyncHandler(async (_req, res) => {
    const [invAgg, expAgg, matAgg, pcbCount] = await Promise.all([
      query(`
        SELECT
          COALESCE(SUM(total_amount), 0)::numeric(14,2) AS total_billed,
          COALESCE(SUM(paid_amount), 0)::numeric(14,2) AS total_collected,
          COALESCE(SUM(balance_due), 0)::numeric(14,2) AS total_receivables
        FROM invoices WHERE status != 'cancelled'
      `),
      query(`SELECT COALESCE(SUM(amount), 0)::numeric(14,2) AS total_expenses FROM expenses`),
      query(`SELECT COALESCE(SUM(quantity * unit_cost), 0)::numeric(14,2) AS material_cost FROM inventory_transactions WHERE transaction_type IN ('stock_out','wastage')`),
      query(`SELECT COALESCE(SUM(quantity), 0)::int AS total_boards FROM sales_orders`),
    ]);

    const billed = Number(invAgg.rows[0].total_billed);
    const expenses = Number(expAgg.rows[0].total_expenses);
    const matCost = Number(matAgg.rows[0].material_cost);
    const totalCost = expenses + matCost;
    const netProfit = Number((billed - totalCost).toFixed(2));
    const profitMarginPct = billed > 0 ? Number(((netProfit / billed) * 100).toFixed(2)) : 0;
    const boards = Number(pcbCount.rows[0].total_boards) || 1;
    const avgCostPerPcb = Number((totalCost / boards).toFixed(2));

    res.json({
      success: true,
      data: {
        totalBilled: billed,
        totalCollected: Number(invAgg.rows[0].total_collected),
        totalReceivables: Number(invAgg.rows[0].total_receivables),
        totalExpenses: expenses,
        materialConsumptionCost: matCost,
        netProfit,
        profitMarginPct,
        avgCostPerPcb,
      },
    });
  })
);

module.exports = router;
