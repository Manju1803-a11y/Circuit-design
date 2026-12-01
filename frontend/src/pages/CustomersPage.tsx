import React, { useEffect, useState } from 'react';
import { Plus, MessageSquare } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

export function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [commForm, setCommForm] = useState({ channel: 'email', subject: '', notes: '', followUpDate: '' });
  const [form, setForm] = useState({
    companyName: '', contactPerson: '', email: '', phone: '', gstin: '', billingAddress: '', city: '', state: '', industry: 'Electronics',
  });

  const loadCustomers = () => {
    apiClient.get('/customers').then((r) => setCustomers(r.data.data || []));
  };

  useEffect(() => { loadCustomers(); }, []);

  const openProfile = async (id: number) => {
    const res = await apiClient.get(`/customers/${id}`);
    setSelected(res.data.data);
  };

  const createCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/customers', form);
    setShowAdd(false);
    setForm({ companyName: '', contactPerson: '', email: '', phone: '', gstin: '', billingAddress: '', city: '', state: '', industry: 'Electronics' });
    loadCustomers();
  };

  const logCommunication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await apiClient.post(`/customers/${selected.id}/communications`, commForm);
    setCommForm({ channel: 'email', subject: '', notes: '', followUpDate: '' });
    openProfile(selected.id);
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">CRM &amp; Customer Management</h4>
          <small className="text-muted">Customer accounts, GSTIN profiles, credit limits, and communication history</small>
        </div>
        <button className="btn btn-pcb-primary d-flex align-items-center gap-1" onClick={() => setShowAdd(!showAdd)}>
          <Plus size={16} /> Register Customer
        </button>
      </div>

      {showAdd && (
        <form onSubmit={createCustomer} className="erp-card p-3 mb-4">
          <div className="row g-3">
            <div className="col-md-4"><label className="form-label small">Company Name</label><input className="form-control" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required /></div>
            <div className="col-md-4"><label className="form-label small">Contact Person</label><input className="form-control" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} required /></div>
            <div className="col-md-4"><label className="form-label small">Email</label><input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
            <div className="col-md-3"><label className="form-label small">Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label small">GSTIN</label><input className="form-control" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label small">City</label><input className="form-control" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div className="col-md-3"><label className="form-label small">Industry</label><input className="form-control" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></div>
          </div>
          <button type="submit" className="btn btn-pcb-primary btn-sm mt-3">Save Customer</button>
        </form>
      )}

      <div className="row g-3">
        <div className={selected ? 'col-lg-7' : 'col-12'}>
          <div className="erp-card p-3">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr><th>Code</th><th>Company</th><th>Contact</th><th>Orders</th><th>Outstanding</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="mono">{c.customer_code}</td>
                      <td>
                        <div className="fw-semibold">{c.company_name}</div>
                        <small className="text-muted">{c.city} | {c.gstin || 'No GSTIN'}</small>
                      </td>
                      <td className="small">{c.contact_person}<br />{c.email}</td>
                      <td>{c.total_orders}</td>
                      <td>₹{Number(c.outstanding_balance).toLocaleString()}</td>
                      <td><StatusBadge status={c.status} /></td>
                      <td><button className="btn btn-sm btn-outline-primary" onClick={() => openProfile(c.id)}>Profile</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {selected && (
          <div className="col-lg-5">
            <div className="erp-card p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="fw-bold mb-0">{selected.company_name}</h6>
                <button className="btn btn-sm btn-close" onClick={() => setSelected(null)} />
              </div>
              <p className="small text-muted mb-3">
                Credit Limit: ₹{Number(selected.credit_limit).toLocaleString()} | Outstanding: ₹{Number(selected.outstanding_balance).toLocaleString()}
              </p>

              <form onSubmit={logCommunication} className="border rounded p-2 mb-3">
                <div className="small fw-semibold mb-2 d-flex align-items-center gap-1"><MessageSquare size={14} /> Log Communication / Follow-up</div>
                <input className="form-control form-control-sm mb-2" placeholder="Subject" value={commForm.subject} onChange={(e) => setCommForm({ ...commForm, subject: e.target.value })} required />
                <textarea className="form-control form-control-sm mb-2" rows={2} placeholder="Notes" value={commForm.notes} onChange={(e) => setCommForm({ ...commForm, notes: e.target.value })} required />
                <div className="d-flex gap-2">
                  <input type="date" className="form-control form-control-sm" value={commForm.followUpDate} onChange={(e) => setCommForm({ ...commForm, followUpDate: e.target.value })} />
                  <button className="btn btn-sm btn-pcb-primary" type="submit">Log</button>
                </div>
              </form>

              <div className="small fw-semibold mb-1">Recent Communications</div>
              {(selected.communications || []).map((cm: any) => (
                <div key={cm.id} className="border-bottom py-2 small">
                  <div className="fw-semibold">{cm.subject}</div>
                  <div className="text-muted">{cm.notes}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
