import { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { apiClient } from '../api/client';

export function ReportsPage() {
  const [analytics, setAnalytics] = useState<any>({});
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadAnalytics = () => {
    const q = startDate && endDate ? `?startDate=${startDate}&endDate=${endDate}` : '';
    apiClient.get(`/reports/analytics${q}`).then((r) => setAnalytics(r.data.data || {}));
  };

  useEffect(() => { loadAnalytics(); }, []);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold mb-0">Reports &amp; Manufacturing Analytics</h4>
          <small className="text-muted">Production output, employee productivity, defect root causes, and expense analysis</small>
        </div>
        <div className="d-flex gap-2 align-items-center">
          <input type="date" className="form-control form-control-sm" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <input type="date" className="form-control form-control-sm" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          <button className="btn btn-sm btn-pcb-primary" onClick={loadAnalytics}>Filter</button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-6">
          <div className="erp-card p-3">
            <h6 className="fw-bold mb-3">Production Output vs Rejections</h6>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.productionOutput || []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="job_number" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="planned_qty" name="Planned" fill="#0b192c" />
                  <Bar dataKey="completed_qty" name="Completed" fill="#10b981" />
                  <Bar dataKey="rejected_qty" name="Rejected" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="erp-card p-3">
            <h6 className="fw-bold mb-3">Employee Productivity (%)</h6>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.employeeProductivity || []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="full_name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="productivity_score" name="Productivity %" fill="#0d9488" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-md-6">
          <div className="erp-card p-3">
            <h6 className="fw-bold mb-2">QC Defect Breakdown</h6>
            <table className="table table-sm mb-0">
              <thead><tr><th>Category</th><th>Severity</th><th>Total</th></tr></thead>
              <tbody>
                {(analytics.defectBreakdown || []).map((d: any, idx: number) => (
                  <tr key={idx}><td>{d.defect_category}</td><td>{d.severity}</td><td>{d.total_defects}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="col-md-6">
          <div className="erp-card p-3">
            <h6 className="fw-bold mb-2">Operational Expenses by Category</h6>
            <table className="table table-sm mb-0">
              <thead><tr><th>Category</th><th>Amount (INR)</th></tr></thead>
              <tbody>
                {(analytics.expenseBreakdown || []).map((e: any, idx: number) => (
                  <tr key={idx}><td>{e.category}</td><td>₹{Number(e.total_amount).toLocaleString()}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
