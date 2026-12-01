import React, { useEffect, useState } from 'react';
import { Plus, ArrowRightCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function EnquiriesPage() {
  const { user, hasPermission } = useAuth();
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    customerId: '',
    projectName: '',
    pcbType: 'Multilayer',
    layerCount: 4,
    boardLengthMm: 100,
    boardWidthMm: 80,
    quantity: 50,
    material: 'FR-4',
    surfaceFinish: 'ENIG',
    assemblyRequired: true,
    assemblyType: 'SMT',
    componentCount: 45,
    testingRequired: 'AOI + E-Test',
    orderTier: 'small_batch',
    notes: '',
  });

  const loadData = () => {
    apiClient.get('/enquiries').then((r) => setEnquiries(r.data.data || []));
    if (hasPermission('customers.read')) {
      apiClient.get('/customers').then((r) => setCustomers(r.data.data || [])).catch(() => {});
    }
  };

  useEffect(() => { loadData(); }, []);

  const createEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/enquiries', form);
    setShowForm(false);
    setMsg('Enquiry / RFQ created successfully.');
    loadData();
  };

  const convertToQuotation = async (id: number) => {
    const res = await apiClient.post(`/enquiries/${id}/convert-to-quotation`, { discountPercent: 0 });
    setMsg(`Generated Quotation ${res.data.data.quotation_number} from enquiry.`);
    loadData();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">Enquiries &amp; RFQ Management</h4>
          <small className="text-muted">Capture customer PCB requirements and convert RFQs directly into priced quotations</small>
        </div>
        {hasPermission('enquiries.write') && (
          <button className="btn btn-pcb-primary d-flex align-items-center gap-1" onClick={() => setShowForm(!showForm)}>
            <Plus size={16} /> New Enquiry / RFQ
          </button>
        )}
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}

      {showForm && (
        <form onSubmit={createEnquiry} className="erp-card p-3 mb-4">
          <h6 className="fw-bold mb-3">Create PCB Manufacturing Enquiry</h6>
          <div className="row g-3">
            {user?.roleSlug !== 'customer' && (
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Customer</label>
                <select className="form-select" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} required>
                  <option value="">Select Customer...</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
                </select>
              </div>
            )}
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Project / Board Name</label>
              <input className="form-control" value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} required />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Layers</label>
              <input type="number" min={1} max={32} className="form-control" value={form.layerCount} onChange={(e) => setForm({ ...form, layerCount: Number(e.target.value) })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Quantity</label>
              <input type="number" min={1} className="form-control" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Length (mm)</label>
              <input type="number" className="form-control" value={form.boardLengthMm} onChange={(e) => setForm({ ...form, boardLengthMm: Number(e.target.value) })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Width (mm)</label>
              <input type="number" className="form-control" value={form.boardWidthMm} onChange={(e) => setForm({ ...form, boardWidthMm: Number(e.target.value) })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Material</label>
              <select className="form-select" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })}>
                <option>FR-4</option><option>High-Tg FR-4</option><option>Rogers 4350B</option><option>Aluminum</option><option>Polyimide</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Surface Finish</label>
              <select className="form-select" value={form.surfaceFinish} onChange={(e) => setForm({ ...form, surfaceFinish: e.target.value })}>
                <option>HASL</option><option>Lead-Free HASL</option><option>ENIG</option><option>OSP</option><option>Immersion Silver</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Order Tier</label>
              <select className="form-select" value={form.orderTier} onChange={(e) => setForm({ ...form, orderTier: e.target.value })}>
                <option value="prototype">Prototype</option>
                <option value="small_batch">Small Batch</option>
                <option value="mass_production">Mass Production</option>
              </select>
            </div>
            <div className="col-md-2 d-flex align-items-end">
              <div className="form-check mb-2">
                <input type="checkbox" className="form-check-input" id="asmReq" checked={form.assemblyRequired} onChange={(e) => setForm({ ...form, assemblyRequired: e.target.checked })} />
                <label className="form-check-label small" htmlFor="asmReq">PCBA Assembly</label>
              </div>
            </div>
          </div>
          <div className="mt-3 d-flex gap-2">
            <button type="submit" className="btn btn-pcb-primary btn-sm">Submit Enquiry</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="erp-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Enquiry #</th>
                <th>Customer</th>
                <th>Project</th>
                <th>Specs</th>
                <th>Qty</th>
                <th>PCBA</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((e) => (
                <tr key={e.id}>
                  <td className="mono fw-semibold">{e.enquiry_number}</td>
                  <td>{e.customer_name}</td>
                  <td>{e.project_name}</td>
                  <td className="small">{e.layer_count}L | {e.board_length_mm}x{e.board_width_mm}mm | {e.material} | {e.surface_finish}</td>
                  <td>{e.quantity}</td>
                  <td>{e.assembly_required ? e.assembly_type : 'Bare PCB'}</td>
                  <td><StatusBadge status={e.status} /></td>
                  <td>
                    {hasPermission('quotations.write') && e.status !== 'quoted' && (
                      <button className="btn btn-sm btn-outline-success d-flex align-items-center gap-1" onClick={() => convertToQuotation(e.id)}>
                        <ArrowRightCircle size={14} /> Convert to Quote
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
