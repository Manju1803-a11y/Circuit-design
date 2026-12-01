const PDFDocument = require('pdfkit');

function buildDocumentHeader(doc, title, docNumber, dateStr) {
  doc.rect(0, 0, doc.page.width, 95).fill('#0B192C');
  doc
    .fillColor('#FFFFFF')
    .fontSize(20)
    .font('Helvetica-Bold')
    .text('triVector Solutions', 40, 25);
  doc
    .fillColor('#36C9E8')
    .fontSize(10)
    .font('Helvetica')
    .text('Precision PCB Fabrication & PCBA Assembly Systems', 40, 50);
  doc
    .fillColor('#CBD5E1')
    .fontSize(8)
    .text('Plot 42, Electronics City Phase II, Bengaluru 560100 | GSTIN: 29AABCP9912K1Z4', 40, 66);

  doc
    .fillColor('#FFFFFF')
    .fontSize(16)
    .font('Helvetica-Bold')
    .text(title, 350, 26, { align: 'right', width: 205 });
  doc
    .fillColor('#10B981')
    .fontSize(11)
    .font('Helvetica-Bold')
    .text(docNumber, 350, 48, { align: 'right', width: 205 });
  doc
    .fillColor('#CBD5E1')
    .fontSize(9)
    .font('Helvetica')
    .text(`Date: ${dateStr}`, 350, 66, { align: 'right', width: 205 });

  doc.fillColor('#0F172A');
}

function generateQuotationPdfBuffer(quotation, customer, items = []) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    buildDocumentHeader(
      doc,
      'QUOTATION',
      quotation.quotation_number,
      new Date(quotation.created_at).toISOString().slice(0, 10)
    );

    doc.y = 115;
    doc.fontSize(11).font('Helvetica-Bold').text('Customer Details', 40, 115);
    doc.fontSize(9.5).font('Helvetica')
      .text(customer.company_name, 40, 132)
      .text(`Attn: ${customer.contact_person} | ${customer.phone || ''}`, 40, 146)
      .text(`Email: ${customer.email} | GSTIN: ${customer.gstin || 'N/A'}`, 40, 160)
      .text(customer.billing_address || '', 40, 174, { width: 260 });

    doc.fontSize(11).font('Helvetica-Bold').text('PCB Technical Specifications', 320, 115);
    doc.fontSize(9.5).font('Helvetica')
      .text(`Layers: ${quotation.layer_count}L | Size: ${quotation.board_length_mm}x${quotation.board_width_mm} mm`, 320, 132)
      .text(`Material: ${quotation.material} | Finish: ${quotation.surface_finish}`, 320, 146)
      .text(`Quantity: ${quotation.quantity} pcs | Assembly: ${quotation.assembly_required ? 'Yes (PCBA)' : 'No'}`, 320, 160)
      .text(`Lead Time: ${quotation.lead_time_days} working days | Valid Until: ${String(quotation.valid_until).slice(0, 10)}`, 320, 174);

    // Table Header
    let y = 215;
    doc.rect(40, y, 515, 24).fill('#102542');
    doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold')
      .text('#', 48, y + 7)
      .text('Description', 72, y + 7)
      .text('Qty', 340, y + 7, { width: 50, align: 'right' })
      .text('Amount (INR)', 420, y + 7, { width: 125, align: 'right' });

    y += 28;
    doc.fillColor('#0F172A').font('Helvetica');

    const rows = items.length > 0
      ? items.map((it) => ({ name: it.item_name, qty: it.quantity, total: Number(it.line_total) }))
      : [
          { name: `PCB Fabrication (${quotation.layer_count}L ${quotation.material}, ${quotation.surface_finish})`, qty: quotation.quantity, total: Number(quotation.fabrication_cost) },
          ...(Number(quotation.assembly_cost) > 0 ? [{ name: 'PCBA Assembly (SMT / THT)', qty: quotation.quantity, total: Number(quotation.assembly_cost) }] : []),
          { name: 'Electrical & Quality Testing Charges', qty: quotation.quantity, total: Number(quotation.testing_charges) },
          { name: 'NRE / Stencil / Tooling Charges', qty: 1, total: Number(quotation.tooling_nre_cost) },
        ];

    rows.forEach((row, idx) => {
      doc.fontSize(9)
        .text(String(idx + 1), 48, y)
        .text(row.name, 72, y, { width: 260 })
        .text(String(row.qty), 340, y, { width: 50, align: 'right' })
        .text(`Rs. ${row.total.toFixed(2)}`, 420, y, { width: 125, align: 'right' });
      y += 22;
      doc.moveTo(40, y - 4).lineTo(555, y - 4).strokeColor('#E2E8F0').stroke();
    });

    y += 12;
    const summaryX = 340;
    const addSummaryRow = (label, val, bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 10.5 : 9.5);
      doc.text(label, summaryX, y, { width: 110 });
      doc.text(`Rs. ${Number(val).toFixed(2)}`, 450, y, { width: 95, align: 'right' });
      y += 18;
    };

    if (Number(quotation.discount_amount) > 0) {
      addSummaryRow(`Discount (${quotation.discount_percent}%):`, -Number(quotation.discount_amount));
    }
    addSummaryRow('Taxable Subtotal:', quotation.subtotal);
    addSummaryRow(`GST (${quotation.gst_rate}%):`, quotation.gst_amount);
    doc.rect(summaryX - 6, y - 2, 221, 22).fill('#ECFDF5');
    doc.fillColor('#065F46');
    addSummaryRow('Grand Total:', quotation.total_amount, true);

    doc.fillColor('#475569').font('Helvetica').fontSize(8.5);
    doc.text(
      `Terms & Conditions: ${quotation.terms_and_conditions || '50% advance with PO, balance prior to dispatch. Standard IPC-A-600/IPC-A-610 workmanship applies.'}`,
      40,
      y + 24,
      { width: 515 }
    );

    doc.end();
  });
}

function generateInvoicePdfBuffer(invoice, customer, order = null) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    buildDocumentHeader(
      doc,
      `${invoice.invoice_type.toUpperCase()} INVOICE`,
      invoice.invoice_number,
      new Date(invoice.issued_at).toISOString().slice(0, 10)
    );

    doc.fontSize(11).font('Helvetica-Bold').text('Billed To', 40, 115);
    doc.fontSize(9.5).font('Helvetica')
      .text(customer.company_name, 40, 132)
      .text(`GSTIN: ${customer.gstin || 'Unregistered'}`, 40, 146)
      .text(customer.billing_address || '', 40, 160, { width: 250 })
      .text(`${customer.city || ''}, ${customer.state || ''}`, 40, 186);

    doc.fontSize(11).font('Helvetica-Bold').text('Invoice Metadata', 320, 115);
    doc.fontSize(9.5).font('Helvetica')
      .text(`Sales Order: ${order ? order.order_number : 'Direct Invoice'}`, 320, 132)
      .text(`Customer PO: ${order?.customer_po_number || 'N/A'}`, 320, 146)
      .text(`Due Date: ${String(invoice.due_date).slice(0, 10)}`, 320, 160)
      .text(`Status: ${String(invoice.status).toUpperCase()}`, 320, 174);

    let y = 220;
    doc.rect(40, y, 515, 24).fill('#102542');
    doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold')
      .text('Particulars', 48, y + 7)
      .text('HSN/SAC', 300, y + 7)
      .text('Taxable Value', 380, y + 7, { width: 165, align: 'right' });

    y += 32;
    doc.fillColor('#0F172A').font('Helvetica').fontSize(9.5);
    doc.text(
      order
        ? `Printed Circuit Board Manufacturing & Assembly (${order.order_number}, Qty: ${order.quantity} pcs)`
        : 'PCB Fabrication & Assembly Services',
      48,
      y,
      { width: 240 }
    );
    doc.text('85340000', 300, y);
    doc.text(`Rs. ${Number(invoice.subtotal).toFixed(2)}`, 380, y, { width: 165, align: 'right' });

    y += 45;
    doc.moveTo(40, y).lineTo(555, y).strokeColor('#CBD5E1').stroke();
    y += 14;

    const addRow = (label, value, bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 10.5 : 9.5);
      doc.text(label, 340, y, { width: 115 });
      doc.text(`Rs. ${Number(value).toFixed(2)}`, 455, y, { width: 90, align: 'right' });
      y += 18;
    };

    addRow('Subtotal:', invoice.subtotal);
    if (Number(invoice.igst_amount) > 0) {
      addRow(`IGST (${invoice.gst_rate}%):`, invoice.igst_amount);
    } else {
      addRow(`CGST (${(Number(invoice.gst_rate) / 2).toFixed(1)}%):`, invoice.cgst_amount);
      addRow(`SGST (${(Number(invoice.gst_rate) / 2).toFixed(1)}%):`, invoice.sgst_amount);
    }
    addRow('Invoice Total:', invoice.total_amount, true);
    addRow('Paid Amount:', invoice.paid_amount);
    addRow('Balance Due:', invoice.balance_due, true);

    doc.end();
  });
}

module.exports = {
  generateQuotationPdfBuffer,
  generateInvoicePdfBuffer,
};
