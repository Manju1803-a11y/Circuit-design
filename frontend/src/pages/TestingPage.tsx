import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function TestingPage() {
  const { hasPermission } = useAuth();
  const [tests, setTests] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    productionJobId: '', testType: 'E-Test', totalBoards: 50, passedBoards: 49, failedBoards: 1, status: 'passed', notes: '',
  });

  const loadData = () => {
    apiClient.get('/testing').then((r) => setTests(r.data.data || []));
    apiClient.get('/production/jobs').then((r) => setJobs(r.data.data || []));
  };

  useEffect(() => { loadData(); }, []);

  const submitTest = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/testing', form);
    setShowAdd(false);
    loadData();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">Electrical &amp; Functional Testing (E-Test, ICT, FCT, AOI)</h4>
          <small className="text-muted">Flying probe, bed-of-nails ICT, functional test logs, and yield telemetry</small>
        </div>
        {hasPermission('quality.write') && (
          <button className="btn btn-pcb-primary d-flex align-items-center gap-1" onClick={() => setShowAdd(!showAdd)}>
            <Plus size={16} /> Log Test Run
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={submitTest} className="erp-card p-3 mb-4">
          <div className="row g-3">
            <div className="col-md-3">
              <label className="form-label small">Production Job</label>
              <select className="form-select" value={form.productionJobId} onChange={(e) => setForm({ ...form, productionJobId: e.target.value })} required>
                <option value="">Select Job...</option>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.job_number}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Test Method</label>
              <select className="form-select" value={form.testType} onChange={(e) => setForm({ ...form, testType: e.target.value })}>
                <option>E-Test</option><option>ICT</option><option>FCT</option><option>AOI</option>
              </select>
            </div>
            <div className="col-md-2"><label className="form-label small">Total Boards</label><input type="number" className="form-control" value={form.totalBoards} onChange={(e) => setForm({ ...form, totalBoards: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">Passed</label><input type="number" className="form-control" value={form.passedBoards} onChange={(e) => setForm({ ...form, passedBoards: Number(e.target.value) })} /></div>
            <div className="col-md-1"><label className="form-label small">Failed</label><input type="number" className="form-control" value={form.failedBoards} onChange={(e) => setForm({ ...form, failedBoards: Number(e.target.value) })} /></div>
            <div className="col-md-2">
              <label className="form-label small">Result</label>
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="passed">Passed</option><option value="conditional">Conditional</option><option value="failed">Failed</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-pcb-primary btn-sm mt-3">Save Test Run</button>
        </form>
      )}

      <div className="erp-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead><tr><th>Test #</th><th>Job #</th><th>Order #</th><th>Type</th><th>Boards (Pass/Fail)</th><th>Yield</th><th>Status</th></tr></thead>
            <tbody>
              {tests.map((t) => (
                <tr key={t.id}>
                  <td className="mono fw-semibold">{t.test_number}</td>
                  <td className="mono">{t.job_number}</td>
                  <td className="mono">{t.order_number}</td>
                  <td><span className="badge bg-info text-dark">{t.test_type}</span></td>
                  <td>{t.total_boards} (<span className="text-success">{t.passed_boards}</span> / <span className="text-danger">{t.failed_boards}</span>)</td>
                  <td className="fw-bold">{t.pass_rate}%</td>
                  <td><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
