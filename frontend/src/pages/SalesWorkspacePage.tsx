import React, { useEffect, useMemo, useState } from 'react';
import { Activity, CalendarClock, CircleDollarSign, Plus, Search, Target, TrendingUp, Users, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

type Lead = {
  id: number; lead_number: string; company_name: string; contact_person: string; email: string | null;
  phone: string; industry: string | null; product_interest: string; application: string | null;
  estimated_value: number; probability: number; stage: string; priority: string; source: string | null;
  next_follow_up_date: string | null; expected_close_date: string | null; notes: string | null; owner_name?: string;
};
type Summary = { total_leads: number; open_pipeline: number; weighted_pipeline: number; followups_due: number; won_this_month: number };

const PRODUCT_OPTIONS = ['AC / VFD Drives', 'Servo Drives & Motors', 'PLC Systems', 'HMI Panels', 'Motion Controllers', 'Industrial Robotics', 'CNC Systems', 'Control Panels / MCC', 'System Integration', 'AMC & Service'];
const STAGES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
const money = (amount: unknown) => `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const nice = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (m: string) => m.toUpperCase());

const emptyForm = {
  companyName: '', contactPerson: '', email: '', phone: '', industry: 'Manufacturing',
  productInterest: 'AC / VFD Drives', application: '', estimatedValue: '', probability: 20,
  stage: 'new', priority: 'normal', source: 'Website', nextFollowUpDate: '', expectedCloseDate: '', notes: '',
};

export function SalesWorkspacePage() {
  const { user } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [summary, setSummary] = useState<Summary>({ total_leads: 0, open_pipeline: 0, weighted_pipeline: 0, followups_due: 0, won_this_month: 0 });
  const [form, setForm] = useState<any>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [leadRes, summaryRes] = await Promise.all([
        apiClient.get('/sales-leads', { params: { search, stage: stageFilter === 'all' ? undefined : stageFilter } }),
        apiClient.get('/sales-leads/summary'),
      ]);
      setLeads(leadRes.data.data || []);
      setSummary(summaryRes.data.data || summary);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not load sales data. Check the API and database connection.');
    } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [search, stageFilter]);

  const cards = useMemo(() => [
    { label: 'Active leads', value: summary.total_leads, icon: <Users size={20} />, foot: 'Leads in your pipeline' },
    { label: 'Open pipeline', value: money(summary.open_pipeline), icon: <Target size={20} />, foot: 'Potential deal value' },
    { label: 'Weighted pipeline', value: money(summary.weighted_pipeline), icon: <TrendingUp size={20} />, foot: 'Value × win probability' },
    { label: 'Follow-ups due', value: summary.followups_due, icon: <CalendarClock size={20} />, foot: `${summary.won_this_month} deals won this month` },
  ], [summary]);

  const createLead = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      await apiClient.post('/sales-leads', { ...form, estimatedValue: Number(form.estimatedValue || 0), probability: Number(form.probability) });
      setForm(emptyForm); setShowForm(false); setMessage('Sales lead saved successfully.'); await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to save the sales lead.');
    } finally { setSaving(false); }
  };

  const updateStage = async (lead: Lead, stage: string) => {
    try {
      await apiClient.patch(`/sales-leads/${lead.id}`, { stage });
      setMessage(`${lead.company_name} moved to ${nice(stage)}.`); await loadData();
    } catch (err: any) { setError(err.response?.data?.message || 'Could not update lead stage.'); }
  };

  return <div>
    <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
      <div>
        <div className="sales-eyebrow mb-2">TRIVECTOR SOLUTIONS · SALES CRM</div>
        <h3 className="fw-bold mb-1">Sales workspace</h3>
        <div className="text-muted small">Manage industrial automation enquiries, opportunities, follow-ups and deal progress.</div>
      </div>
      <button className="btn btn-pcb-primary d-flex align-items-center gap-2" onClick={() => setShowForm((v) => !v)}>
        {showForm ? <X size={16} /> : <Plus size={16} />} {showForm ? 'Close form' : 'Add new lead'}
      </button>
    </div>

    {error && <div className="alert alert-danger py-2 small">{error}</div>}
    {message && <div className="alert alert-success py-2 small d-flex justify-content-between">{message}<button className="btn-close" aria-label="Dismiss" onClick={() => setMessage('')} /></div>}

    <div className="row g-3 mb-4">
      {cards.map((card) => <div className="col-6 col-xl-3" key={card.label}>
        <div className="kpi-card h-100" style={{ borderLeftColor: '#2877ef' }}>
          <div className="d-flex justify-content-between align-items-start gap-2">
            <div><div className="text-muted small fw-semibold">{card.label}</div><div className="fs-4 fw-bold mt-2">{card.value}</div><div className="small text-muted mt-1">{card.foot}</div></div>
            <div className="sales-kpi-icon">{card.icon}</div>
          </div>
        </div>
      </div>)}
    </div>

    {showForm && <form onSubmit={createLead} className="erp-card p-3 p-lg-4 mb-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div><div className="sales-eyebrow mb-1">NEW OPPORTUNITY</div><h5 className="fw-bold mb-0">Capture a sales lead</h5></div>
        <span className="badge rounded-pill text-bg-light border">Owner: {user?.fullName || 'Current user'}</span>
      </div>
      <div className="sales-form-section mb-3">
        <div className="small fw-bold mb-3">Customer & contact information</div>
        <div className="row g-3">
          <div className="col-md-4"><label className="form-label small fw-semibold">Company name *</label><input className="form-control" value={form.companyName} onChange={e=>setForm({...form,companyName:e.target.value})} required minLength={2} placeholder="Company / plant name" /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Contact person *</label><input className="form-control" value={form.contactPerson} onChange={e=>setForm({...form,contactPerson:e.target.value})} required placeholder="Decision maker / buyer" /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Industry</label><select className="form-select" value={form.industry} onChange={e=>setForm({...form,industry:e.target.value})}>{['Manufacturing','Automotive','Packaging','Food & Beverage','Pharmaceuticals','Textiles','Machine Building','Water & Wastewater','Metals & Steel','Electronics','Other'].map(x=><option key={x}>{x}</option>)}</select></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Business email</label><input type="email" className="form-control" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="name@company.com" /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Phone / WhatsApp *</label><input className="form-control" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required placeholder="+91 ..." /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Lead source</label><select className="form-select" value={form.source} onChange={e=>setForm({...form,source:e.target.value})}>{['Website','Phone call','Email','Referral','Trade show','LinkedIn','Existing customer','Other'].map(x=><option key={x}>{x}</option>)}</select></div>
        </div>
      </div>
      <div className="sales-form-section mb-3">
        <div className="small fw-bold mb-3">Automation requirement & opportunity</div>
        <div className="row g-3">
          <div className="col-md-4"><label className="form-label small fw-semibold">Product / solution *</label><select className="form-select" value={form.productInterest} onChange={e=>setForm({...form,productInterest:e.target.value})}>{PRODUCT_OPTIONS.map(x=><option key={x}>{x}</option>)}</select></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Estimated opportunity value (₹)</label><input type="number" min="0" step="1000" className="form-control" value={form.estimatedValue} onChange={e=>setForm({...form,estimatedValue:e.target.value})} placeholder="e.g. 250000" /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Win probability</label><div className="input-group"><input type="number" min="0" max="100" className="form-control" value={form.probability} onChange={e=>setForm({...form,probability:e.target.value})}/><span className="input-group-text">%</span></div></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Pipeline stage</label><select className="form-select" value={form.stage} onChange={e=>setForm({...form,stage:e.target.value})}>{STAGES.map(x=><option key={x} value={x}>{nice(x)}</option>)}</select></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Priority</label><select className="form-select" value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Expected close date</label><input type="date" className="form-control" value={form.expectedCloseDate} onChange={e=>setForm({...form,expectedCloseDate:e.target.value})}/></div>
          <div className="col-12"><label className="form-label small fw-semibold">Application / project requirement</label><textarea className="form-control" rows={2} value={form.application} onChange={e=>setForm({...form,application:e.target.value})} placeholder="Machine details, motor rating, cycle time, automation challenge, scope..." /></div>
          <div className="col-md-4"><label className="form-label small fw-semibold">Next follow-up date</label><input type="date" className="form-control" value={form.nextFollowUpDate} onChange={e=>setForm({...form,nextFollowUpDate:e.target.value})}/></div>
          <div className="col-md-8"><label className="form-label small fw-semibold">Sales notes</label><input className="form-control" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Meeting notes, quotation status, next action..." /></div>
        </div>
      </div>
      <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-outline-secondary" onClick={()=>setShowForm(false)}>Cancel</button><button type="submit" className="btn btn-pcb-primary px-4" disabled={saving}>{saving?'Saving...':'Save sales lead'}</button></div>
    </form>}

    <div className="erp-card p-3">
      <div className="d-flex flex-column flex-md-row justify-content-between gap-3 align-items-md-center mb-3">
        <div><div className="sales-eyebrow mb-1">PIPELINE</div><h5 className="fw-bold mb-0">Opportunities & follow-ups</h5></div>
        <div className="d-flex flex-column flex-sm-row gap-2">
          <label className="input-group input-group-sm" style={{minWidth:230}}><span className="input-group-text bg-white"><Search size={14}/></span><input className="form-control" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search company or contact" /></label>
          <select className="form-select form-select-sm" value={stageFilter} onChange={e=>setStageFilter(e.target.value)} style={{minWidth:140}}><option value="all">All stages</option>{STAGES.map(x=><option key={x} value={x}>{nice(x)}</option>)}</select>
        </div>
      </div>
      {loading ? <div className="text-center text-muted py-5">Loading sales pipeline...</div> : leads.length===0 ? <div className="text-center py-5"><div className="sales-kpi-icon mx-auto mb-3"><Activity size={20}/></div><div className="fw-semibold">No leads found</div><div className="text-muted small mt-1">Add a lead to start building your automation sales pipeline.</div></div> :
        <div className="table-responsive"><table className="table table-hover align-middle mb-0"><thead><tr><th>Lead / company</th><th>Contact</th><th>Product interest</th><th>Opportunity</th><th>Stage</th><th>Follow-up</th><th>Owner</th></tr></thead><tbody>
          {leads.map(lead=><tr key={lead.id}>
            <td><div className="mono small text-muted">{lead.lead_number}</div><div className="fw-bold">{lead.company_name}</div><div className="small text-muted">{lead.industry || 'Industry not set'}</div></td>
            <td><div className="fw-semibold small">{lead.contact_person}</div><div className="small text-muted">{lead.email || lead.phone}</div></td>
            <td><span className="small fw-semibold">{lead.product_interest}</span><div className="small text-muted">{lead.source || 'Direct'}</div></td>
            <td><div className="fw-bold">{money(lead.estimated_value)}</div><div className="small text-muted">{lead.probability}% probability</div></td>
            <td><select aria-label={`Stage for ${lead.company_name}`} className={`form-select form-select-sm sales-stage-select`} value={lead.stage} onChange={e=>updateStage(lead,e.target.value)}>{STAGES.map(x=><option key={x} value={x}>{nice(x)}</option>)}</select></td>
            <td className="small">{lead.next_follow_up_date ? String(lead.next_follow_up_date).slice(0,10) : '—'}</td>
            <td className="small">{lead.owner_name || user?.fullName || '—'}</td>
          </tr>)}
        </tbody></table></div>}
    </div>
  </div>;
}
