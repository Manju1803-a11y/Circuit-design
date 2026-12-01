const test = require('node:test');
const assert = require('node:assert/strict');
const { requireRoles, requirePermissions } = require('../../src/middleware/rbac');
const { FABRICATION_STAGES, ASSEMBLY_STAGES, ROLES } = require('../../src/db/constants');
const { generateQuotationPdfBuffer, generateInvoicePdfBuffer } = require('../../src/services/pdfService');

test('All 11 ERP roles and 14 fabrication stages are defined', () => {
  assert.equal(ROLES.length, 11);
  assert.equal(FABRICATION_STAGES.length, 14);
  assert.equal(ASSEMBLY_STAGES.length, 10);
});

test('RBAC middleware enforces roles and permissions strictly', () => {
  const mw = requirePermissions('finance.write');
  let capturedErr = null;
  mw({ user: { roleSlug: 'production_operator', permissions: ['production.read'] } }, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 403);

  let okErr = null;
  mw({ user: { roleSlug: 'finance_manager', permissions: ['finance.read', 'finance.write'] } }, {}, (err) => {
    okErr = err;
  });
  assert.equal(okErr, undefined);

  const roleMw = requireRoles('production_manager');
  let roleErr = null;
  roleMw({ user: { roleSlug: 'super_admin' } }, {}, (err) => {
    roleErr = err;
  });
  assert.equal(roleErr, undefined);
});

test('PDF service generates valid PDF buffers for Quotation and Invoice', async () => {
  const qBuf = await generateQuotationPdfBuffer(
    {
      quotation_number: 'QT-2026-0001',
      created_at: new Date(),
      valid_until: '2026-12-31',
      layer_count: 4,
      board_length_mm: 100,
      board_width_mm: 80,
      material: 'FR-4',
      surface_finish: 'ENIG',
      quantity: 50,
      assembly_required: true,
      lead_time_days: 10,
      fabrication_cost: 20000,
      assembly_cost: 8500,
      testing_charges: 1500,
      tooling_nre_cost: 4500,
      discount_percent: 0,
      discount_amount: 0,
      subtotal: 34500,
      gst_rate: 18,
      gst_amount: 6210,
      total_amount: 40710,
    },
    { company_name: 'Test Electronics', contact_person: 'A. Rao', email: 'test@example.com' }
  );
  assert.ok(Buffer.isBuffer(qBuf));
  assert.equal(qBuf.subarray(0, 4).toString(), '%PDF');

  const invBuf = await generateInvoicePdfBuffer(
    {
      invoice_number: 'INV-2026-0001',
      invoice_type: 'GST',
      issued_at: new Date(),
      due_date: '2026-12-31',
      status: 'unpaid',
      subtotal: 34500,
      gst_rate: 18,
      cgst_amount: 3105,
      sgst_amount: 3105,
      igst_amount: 0,
      total_amount: 40710,
      paid_amount: 0,
      balance_due: 40710,
    },
    { company_name: 'Test Electronics' }
  );
  assert.ok(Buffer.isBuffer(invBuf));
  assert.equal(invBuf.subarray(0, 4).toString(), '%PDF');
});
