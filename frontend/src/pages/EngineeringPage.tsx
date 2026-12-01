import React, { useEffect, useState } from 'react';
import { UploadCloud, CheckCircle2, FileCode2 } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function EngineeringPage() {
  const { user, hasPermission } = useAuth();
  const [files, setFiles] = useState<any[]>([]);
  const [bom, setBom] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [salesOrderId, setSalesOrderId] = useState('');
  const [fileCategory, setFileCategory] = useState('gerber');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');

  const loadData = () => {
    apiClient.get('/engineering/files').then((r) => setFiles(r.data.data || []));
    apiClient.get('/engineering/bom').then((r) => setBom(r.data.data || []));
    apiClient.get('/orders').then((r) => setOrders(r.data.data || []));
  };

  useEffect(() => { loadData(); }, []);

  const uploadDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    const fd = new FormData();
    fd.append('file', selectedFile);
    if (salesOrderId) fd.append('salesOrderId', salesOrderId);
    fd.append('fileCategory', fileCategory);
    fd.append('engineeringNotes', notes);
    await apiClient.post('/engineering/files', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    setSelectedFile(null);
    setNotes('');
    setMsg('Engineering file uploaded with automatic versioning.');
    loadData();
  };

  const approveDfm = async (id: number) => {
    await apiClient.patch(`/engineering/files/${id}/approve`, {
      approvalStatus: 'approved',
      engineeringNotes: 'DFM checklist verified and approved for CAM.',
    });
    setMsg('Design approved for CAM & Production.');
    loadData();
  };

  return (
    <div>
      <div className="mb-3">
        <h4 className="fw-bold mb-0">Engineering &amp; Design Management</h4>
        <small className="text-muted">Gerber, Drill, BOM &amp; ZIP version control, DFM checklist, and CAM approval</small>
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}

      {hasPermission('engineering.write') && (
        <form onSubmit={uploadDesign} className="erp-card p-3 mb-4">
          <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><UploadCloud size={18} /> Upload Gerber / Drill / BOM / ZIP</h6>
          <div className="row g-3">
            <div className="col-md-3">
              <label className="form-label small">Sales Order</label>
              <select className="form-select" value={salesOrderId} onChange={(e) => setSalesOrderId(e.target.value)}>
                <option value="">General / Unassigned</option>
                {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Category</label>
              <select className="form-select" value={fileCategory} onChange={(e) => setFileCategory(e.target.value)}>
                <option value="gerber">Gerber</option>
                <option value="bom">BOM</option>
                <option value="drill">Drill File</option>
                <option value="zip">ZIP Package</option>
                <option value="pick_and_place">Pick &amp; Place</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small">Design File (.gbr, .drl, .csv, .zip, .pdf)</label>
              <input type="file" className="form-control" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} required />
            </div>
            <div className="col-md-3">
              <label className="form-label small">Engineering Notes</label>
              <input className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Impedance, stackup notes..." />
            </div>
          </div>
          <button type="submit" className="btn btn-pcb-primary btn-sm mt-3">Upload File</button>
        </form>
      )}

      <div className="erp-card p-3 mb-4">
        <h6 className="fw-bold mb-3 d-flex align-items-center gap-2"><FileCode2 size={17} /> Engineering Files &amp; DFM Status</h6>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr><th>File Name</th><th>Order #</th><th>Category</th><th>Version</th><th>Notes</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {files.map((f) => (
                <tr key={f.id}>
                  <td className="fw-semibold">{f.original_name}</td>
                  <td className="mono">{f.order_number || '-'}</td>
                  <td className="text-uppercase small">{f.file_category}</td>
                  <td><span className="badge bg-secondary">v{f.version}</span></td>
                  <td className="small text-muted">{f.engineering_notes || '-'}</td>
                  <td><StatusBadge status={f.approval_status} /></td>
                  <td>
                    {user?.roleSlug !== 'customer' && hasPermission('engineering.write') && f.approval_status !== 'approved' && (
                      <button className="btn btn-sm btn-outline-success d-flex align-items-center gap-1" onClick={() => approveDfm(f.id)}>
                        <CheckCircle2 size={14} /> Approve DFM
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="erp-card p-3">
        <h6 className="fw-bold mb-3">Bill of Materials (BOM) Breakdown</h6>
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr><th>Order #</th><th>Designator</th><th>Part Number</th><th>Package</th><th>Mount</th><th>Qty/Board</th><th>Stock</th></tr>
            </thead>
            <tbody>
              {bom.map((b) => (
                <tr key={b.id}>
                  <td className="mono">{b.order_number}</td>
                  <td className="mono">{b.designator}</td>
                  <td className="fw-semibold">{b.part_number}</td>
                  <td>{b.package_type}</td>
                  <td><span className="badge bg-info text-dark">{b.mount_type}</span></td>
                  <td>{b.quantity_per_board}</td>
                  <td>{b.current_stock ?? 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
