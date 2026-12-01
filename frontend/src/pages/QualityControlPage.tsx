import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function QualityControlPage() {
  const { hasPermission } = useAuth();
  const [inspections, setInspections] = useState<any[]>([]);
  const [defects, setDefects] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    inspectionType: 'IPQC', productionJobId: '', sampleSize: 20, passedQty: 19, failedQty: 1,
    status: 'passed', rootCause: '', capaAction: '',
  });

  const loadData = () => {
    apiClient.get('/quality/inspections').then((r) => setInspections(r.data.data || []));
    apiClient.get('/quality/defects').then((r) => setDefects(r.data.data || []));
    apiClient.get('/production/jobs').then((r) => setJobs(r.data.data || []));
  };

  useEffect(() => { loadData(); }, []);

  const submitQc = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/quality/inspections', form);
    setShowAdd(false);
    loadData();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">Quality Control (IQC, IPQC, FQC, AOI) &amp; CAPA</h4>
          <small className="text-muted">Defect tracking, root cause analysis, rework status, and corrective &amp; preventive actions</small>
        </div>
        {hasPermission('quality.write') && (
          <button className="btn btn-pcb-primary d-flex align-items-center gap-1" onClick={() => setShowAdd(!showAdd)}>
            <Plus size={16} /> Record QC Inspection
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={submitQc} className="erp-card p-3 mb-4">
          <div className="row g-3">
            <div className="col-md-2">
              <label className="form-label small">QC Type</label>
              <select className="form-select" value={form.inspectionType} onChange={(e) => setForm({ ...form, inspectionType: e.target.value })}>
                <option>IQC</option><option>IPQC</option><option>FQC</option><option>AOI</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small">Production Job</label>
              <select className="form-select" value={form.productionJobId} onChange={(e) => setForm({ ...form, productionJobId: e.target.value })}>
                <option value="">Select Job...</option>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.job_number}</option>)}
              </select>
            </div>
            <div className="col-md-2"><label className="form-label small">Sample</label><input type="number" className="form-control" value={form.sampleSize} onChange={(e) => setForm({ ...form, sampleSize: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">Passed</label><input type="number" className="form-control" value={form.passedQty} onChange={(e) => setForm({ ...form, passedQty: Number(e.target.value) })} /></div>
            <div className="col-md-1"><label className="form-label small">Failed</label><input type="number" className="form-control" value={form.failedQty} onChange={(e) => setForm({ ...form, failedQty: Number(e.target.value) })} /></div>
            <div className="col-md-2">
              <label className="form-label small">Result</label>
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="passed">Passed</option><option value="rework">Rework</option><option value="failed">Failed</option>
              </select>
            </div>
            <div className="col-md-6"><label className="form-label small">Root Cause</label><input className="form-control" value={form.rootCause} onChange={(e) => setForm({ ...form, rootCause: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label small">CAPA Action</label><input className="form-control" value={form.capaAction} onChange={(e) => setForm({ ...form, capaAction: e.target.value })} /></div>
          </div>
          <button type="submit" className="btn btn-pcb-primary btn-sm mt-3">Save QC Record</button>
        </form>
      )}

      <div className="erp-card p-3 mb-4">
        <h6 className="fw-bold mb-3">Inspection Records</h6>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead><tr><th>QC #</th><th>Type</th><th>Job #</th><th>Pass / Fail</th><th>Root Cause &amp; CAPA</th><th>Status</th></tr></thead>
            <tbody>
              {inspections.map((q) => (
                <tr key={q.id}>
                  <td className="mono fw-semibold">{q.inspection_number}</td>
                  <td><span className="badge bg-dark">{q.inspection_type}</span></td>
                  <td className="mono">{q.job_number || '-'}</td>
                  <td><span className="text-success fw-semibold">{q.passed_qty}</span> / <span className="text-danger">{q.failed_qty}</span> (of {q.sample_size})</td>
                  <td className="small">{q.root_cause || '-'}<br /><span className="text-muted">{q.capa_action}</span></td>
                  <td><StatusBadge status={q.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="erp-card p-3">
        <h6 className="fw-bold mb-3">Defect Log &amp; Rework</h6>
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead><tr><th>Defect Code</th><th>Category</th><th>Job #</th><th>Severity</th><th>Qty</th><th>Rework</th></tr></thead>
            <tbody>
              {defects.map((d) => (
                <tr key={d.id}>
                  <td className="mono">{d.defect_code}</td>
                  <td>{d.defect_category}</td>
                  <td className="mono">{d.job_number || '-'}</td>
                  <td><span className="badge bg-warning text-dark">{d.severity}</span></td>
                  <td>{d.quantity}</td>
                  <td><StatusBadge status={d.rework_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
