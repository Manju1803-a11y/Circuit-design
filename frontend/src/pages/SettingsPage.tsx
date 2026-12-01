import React, { useEffect, useMemo, useState } from 'react';
import { History, Shield, UserPlus, Users } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function SettingsPage() {
  const { user, hasPermission } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', territory: 'Karnataka' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const salesRole = useMemo(() => roles.find((role) => role.slug === 'sales_executive'), [roles]);
  const salesUsers = useMemo(() => users.filter((item) => item.role_slug === 'sales_executive'), [users]);

  const loadData = async () => {
    const jobs: Promise<any>[] = [
      apiClient.get('/auth/sessions').then((r) => setSessions(r.data.data || [])).catch(() => {}),
      apiClient.get('/users/roles').then((r) => setRoles(r.data.data || [])).catch(() => {}),
    ];
    if (hasPermission('users.manage')) jobs.push(apiClient.get('/users').then((r) => setUsers(r.data.data || [])).catch(() => {}));
    if (hasPermission('audit.view')) jobs.push(apiClient.get('/users/audit-logs').then((r) => setAuditLogs(r.data.data || [])).catch(() => {}));
    await Promise.all(jobs);
  };
  useEffect(() => { loadData(); }, []);

  const createSalesUser = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setMsg(''); setError('');
    if (!salesRole?.id) { setError('Sales Executive role is not available. Run the database seed command and retry.'); setSaving(false); return; }
    try {
      await apiClient.post('/users', {
        fullName: form.fullName, email: form.email, password: form.password, phone: form.phone,
        roleId: salesRole.id, department: `Sales · ${form.territory}`,
      });
      setMsg('Sales Executive account created successfully.');
      setForm({ fullName: '', email: '', password: '', phone: '', territory: 'Karnataka' });
      await loadData();
    } catch (err: any) { setError(err.response?.data?.message || 'Could not create the Sales Executive account.'); }
    finally { setSaving(false); }
  };

  const toggleActive = async (salesUser: any) => {
    try { await apiClient.patch(`/users/${salesUser.id}`, { isActive: !salesUser.is_active }); await loadData(); }
    catch (err: any) { setError(err.response?.data?.message || 'Could not update this sales account.'); }
  };

  return <div>
    <div className="mb-4"><div className="sales-eyebrow mb-2">ACCOUNT & ACCESS CONTROL</div><h3 className="fw-bold mb-1">Settings & sales team access</h3><div className="text-muted small">Manage your account, sales representatives, session activity and audit history.</div></div>
    {msg && <div className="alert alert-success py-2 small">{msg}</div>}{error && <div className="alert alert-danger py-2 small">{error}</div>}

    <div className="erp-card p-3 p-lg-4 mb-4">
      <h6 className="fw-bold mb-2">Your profile & active sessions</h6>
      <div className="small text-muted mb-3">Signed in as <strong>{user?.fullName}</strong> ({user?.email}) · Role: <strong>{user?.roleName}</strong></div>
      <div className="table-responsive"><table className="table table-sm align-middle mb-0"><thead><tr><th>Session ID</th><th>IP address</th><th>Browser / device</th><th>Expires</th><th>Status</th></tr></thead><tbody>
        {sessions.slice(0, 5).map((session) => <tr key={session.id}><td className="mono">#{session.id}</td><td className="mono small">{session.ip_address || '—'}</td><td className="small text-truncate" style={{maxWidth:280}}>{session.user_agent}</td><td className="small">{String(session.expires_at).slice(0,10)}</td><td><StatusBadge status={session.is_revoked ? 'rejected' : 'active'} /></td></tr>)}
        {sessions.length===0 && <tr><td colSpan={5} className="text-muted small text-center py-3">No active sessions available.</td></tr>}
      </tbody></table></div>
    </div>

    {hasPermission('users.manage') && <div className="erp-card p-3 p-lg-4 mb-4">
      <div className="d-flex align-items-center gap-2 mb-1"><div className="sales-kpi-icon"><UserPlus size={19}/></div><div><h5 className="fw-bold mb-0">Create a Sales Executive</h5><div className="small text-muted">Create a dedicated account for a member of your industrial automation sales team.</div></div></div>
      <form onSubmit={createSalesUser} className="row g-3 mt-1">
        <div className="col-md-4"><label className="form-label small fw-semibold">Sales representative name *</label><input className="form-control" value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} required minLength={2} placeholder="Full name" /></div>
        <div className="col-md-4"><label className="form-label small fw-semibold">Work email *</label><input type="email" className="form-control" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required placeholder="name@trivectorsolutions.com" /></div>
        <div className="col-md-4"><label className="form-label small fw-semibold">Temporary password *</label><input type="password" className="form-control" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required minLength={8} placeholder="Minimum 8 characters" /></div>
        <div className="col-md-4"><label className="form-label small fw-semibold">Phone number</label><input className="form-control" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+91 ..." /></div>
        <div className="col-md-4"><label className="form-label small fw-semibold">Sales territory</label><select className="form-select" value={form.territory} onChange={e=>setForm({...form,territory:e.target.value})}>{['Karnataka','Tamil Nadu','Telangana','Andhra Pradesh','Kerala','Maharashtra','Pan India','Other'].map(x=><option key={x}>{x}</option>)}</select></div>
        <div className="col-md-4"><label className="form-label small fw-semibold">Assigned system role</label><input className="form-control" value="Sales Executive" disabled readOnly /></div>
        <div className="col-12 d-flex justify-content-end"><button type="submit" className="btn btn-pcb-primary px-4" disabled={saving || !salesRole}>{saving?'Creating account...':'Create Sales Account'}</button></div>
      </form>
      <hr className="my-4" />
      <div className="d-flex justify-content-between align-items-center mb-3"><div className="d-flex align-items-center gap-2"><Users size={18}/><h6 className="fw-bold mb-0">Sales team accounts</h6></div><span className="badge rounded-pill text-bg-light border">{salesUsers.length} representatives</span></div>
      <div className="table-responsive"><table className="table table-sm align-middle mb-0"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Territory</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {salesUsers.map((salesUser)=><tr key={salesUser.id}><td className="fw-semibold">{salesUser.full_name}</td><td className="small">{salesUser.email}</td><td className="small">{salesUser.phone || '—'}</td><td className="small">{String(salesUser.department || '').replace(/^Sales\s*[·-]\s*/, '') || '—'}</td><td><StatusBadge status={salesUser.is_active?'active':'rejected'}/></td><td><button className="btn btn-sm btn-outline-secondary" onClick={()=>toggleActive(salesUser)}>{salesUser.is_active?'Deactivate':'Activate'}</button></td></tr>)}
        {salesUsers.length===0 && <tr><td colSpan={6} className="text-center text-muted small py-4">No Sales Executive accounts yet. Use the form above to add your first representative.</td></tr>}
      </tbody></table></div>
    </div>}

    {hasPermission('audit.view') && <div className="erp-card p-3 p-lg-4"><h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><History size={17}/> Recent audit logs</h6><div className="table-responsive"><table className="table table-sm mb-0"><thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead><tbody>
      {auditLogs.slice(0,15).map((log)=><tr key={log.id}><td className="small mono">{String(log.created_at).replace('T',' ').slice(0,19)}</td><td className="small">{log.actor_name || 'System'}</td><td className="small fw-semibold"><Shield size={12} className="me-1"/>{log.action}</td><td className="small">{log.entity_type} #{log.entity_id}</td></tr>)}
    </tbody></table></div></div>}
  </div>;
}
