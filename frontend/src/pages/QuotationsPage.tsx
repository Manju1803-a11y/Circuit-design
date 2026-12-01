import React, { useEffect, useState } from 'react';
import { Plus, FileDown, CheckCircle, Calculator } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function QuotationsPage() {
  const { hasPermission } = useAuth();
  const [quotations, setQuotations] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    customerId: '', layerCount: 4, boardLengthMm: 100, boardWidthMm: 80, quantity: 50,
    material: 'FR-4', surfaceFinish: 'ENIG', assemblyRequired: true, componentCount: 40,
    testingRequired: 'AOI + E-Test', discountPercent: 5, gstRate: 18,
  });

  const loadData = () => {
    apiClient.get('/quotations').then((r) => setQuotations(r.data.data || []));
    if (hasPermission('customers.read')) {
      apiClient.get('/customers').then((r) => setCustomers(r.data.data || [])).catch(() => {});
    }
  };

  useEffect(() => { loadData(); }, []);

  const runCalculator = async () => {
    const res = await apiClient.post('/quotations/calculate', form);
    setPreview(res.data.data);
  };

  const createQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiClient.post('/quotations', form);
    setMsg(`Created quotation ${res.data.data.quotation_number}`);
    setShowCreate(false);
    loadData();
  };

  const approveQuotation = async (id: number) => {
    const res = await apiClient.post(`/quotations/${id}/approve`, { priority: 'high' });
    setMsg(res.data.message);
    loadData();
  };

  const downloadPdf = async (q: any) => {
    const res = await apiClient.get(`/quotations/${q.id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${q.quotation_number}.pdf`;
    link.click();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">Quotation Management &amp; Pricing Engine</h4>
          <small className="text-muted">Automated PCB cost estimation, GST computation, PDF export, and one-click order conversion</small>
        </div>
        {hasPermission('quotations.write') && (
          <button className="btn btn-pcb-primary d-flex align-items-center gap-1" onClick={() => setShowCreate(!showCreate)}>
            <Plus size={16} /> New Quotation
          </button>
        )}
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}

      {showCreate && (
        <form onSubmit={createQuotation} className="erp-card p-3 mb-4">
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Customer</label>
              <select className="form-select" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} required>
                <option value="">Select customer...</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
              </select>
            </div>
            <div className="col-md-2"><label className="form-label small">Layers</label><input type="number" className="form-control" value={form.layerCount} onChange={(e) => setForm({ ...form, layerCount: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">Length (mm)</label><input type="number" className="form-control" value={form.boardLengthMm} onChange={(e) => setForm({ ...form, boardLengthMm: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">Width (mm)</label><input type="number" className="form-control" value={form.boardWidthMm} onChange={(e) => setForm({ ...form, boardWidthMm: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">Quantity</label><input type="number" className="form-control" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
            <div className="col-md-3"><label className="form-label small">Material</label><select className="form-select" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })}><option>FR-4</option><option>High-Tg FR-4</option><option>Rogers 4350B</option><option>Aluminum</option></select></div>
            <div className="col-md-3"><label className="form-label small">Surface Finish</label><select className="form-select" value={form.surfaceFinish} onChange={(e) => setForm({ ...form, surfaceFinish: e.target.value })}><option>HASL</option><option>ENIG</option><option>OSP</option></select></div>
            <div className="col-md-2"><label className="form-label small">Discount %</label><input type="number" className="form-control" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">Components</label><input type="number" className="form-control" value={form.componentCount} onChange={(e) => setForm({ ...form, componentCount: Number(e.target.value) })} /></div>
            <div className="col-md-2 d-flex align-items-end">
              <div className="form-check mb-2">
                <input type="checkbox" className="form-check-input" checked={form.assemblyRequired} onChange={(e) => setForm({ ...form, assemblyRequired: e.target.checked })} id="qtAsm" />
                <label className="form-check-label small" htmlFor="qtAsm">Include PCBA</label>
              </div>
            </div>
          </div>

          <div className="mt-3 d-flex flex-wrap gap-2 align-items-center">
            <button type="button" className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1" onClick={runCalculator}>
              <Calculator size={14} /> Preview Cost Breakdown
            </button>
            <button type="submit" className="btn btn-pcb-primary btn-sm">Generate Quotation</button>
          </div>

          {preview && (
            <div className="alert alert-info mt-3 mb-0 small">
              <strong>Estimated Pricing:</strong> Fab ₹{preview.fabricationCost} + Assembly ₹{preview.assemblyCost} + Testing ₹{preview.testingCharges} + NRE ₹{preview.toolingNreCost} − Discount ₹{preview.discountAmount} + GST (18%) ₹{preview.gstAmount} = <strong>₹{preview.totalAmount}</strong> (₹{preview.unitCostPerPcb}/PCB, Lead Time: {preview.leadTimeDays} days)
            </div>
          )}
        </form>
      )}

      <div className="erp-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr><th>Quote #</th><th>Customer</th><th>Specs</th><th>Qty</th><th>Subtotal</th><th>Total (incl GST)</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {quotations.map((q) => (
                <tr key={q.id}>
                  <td className="mono fw-semibold">{q.quotation_number}</td>
                  <td>{q.customer_name}</td>
                  <td className="small">{q.layer_count}L {q.material} ({q.board_length_mm}x{q.board_width_mm}mm)</td>
                  <td>{q.quantity}</td>
                  <td>₹{Number(q.subtotal).toLocaleString()}</td>
                  <td className="fw-semibold">₹{Number(q.total_amount).toLocaleString()}</td>
                  <td><StatusBadge status={q.status} /></td>
                  <td className="d-flex gap-1">
                    <button className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1" onClick={() => downloadPdf(q)}>
                      <FileDown size={14} /> PDF
                    </button>
                    {hasPermission('quotations.approve') && q.status === 'sent' && (
                      <button className="btn btn-sm btn-success d-flex align-items-center gap-1" onClick={() => approveQuotation(q.id)}>
                        <CheckCircle size={14} /> Approve &amp; Create Order
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
