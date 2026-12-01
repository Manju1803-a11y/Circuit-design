import React, { useEffect, useState } from 'react';
import { AlertTriangle, Cpu, CalendarPlus } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function ProductionPlanningPage() {
  const { hasPermission } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [machines, setMachines] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [bottlenecks, setBottlenecks] = useState<any>({ flaggedJobs: [], stageBottlenecks: [] });
  const [schedForm, setSchedForm] = useState({
    machineId: '', productionJobId: '', employeeId: '', shiftName: 'Shift A (06:00-14:00)',
    scheduledStart: '', scheduledEnd: '',
  });

  const loadData = () => {
    apiClient.get('/production/jobs').then((r) => setJobs(r.data.data || []));
    apiClient.get('/production/machines').then((r) => setMachines(r.data.data || []));
    apiClient.get('/production/employees').then((r) => setEmployees(r.data.data || []));
    apiClient.get('/production/schedules').then((r) => setSchedules(r.data.data || []));
    apiClient.get('/production/bottlenecks').then((r) => setBottlenecks(r.data.data || { flaggedJobs: [], stageBottlenecks: [] }));
  };

  useEffect(() => { loadData(); }, []);

  const createSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/production/schedules', schedForm);
    loadData();
  };

  return (
    <div>
      <div className="mb-3">
        <h4 className="fw-bold mb-0">Production Planning &amp; Machine Scheduling</h4>
        <small className="text-muted">Job cards, capacity planning, machine allocation, shift scheduling, and bottleneck detection</small>
      </div>

      {bottlenecks.flaggedJobs?.length > 0 && (
        <div className="alert alert-warning d-flex align-items-start gap-2">
          <AlertTriangle size={20} className="mt-1 flex-shrink-0" />
          <div>
            <strong>Active Bottleneck Alerts ({bottlenecks.flaggedJobs.length}):</strong>
            {bottlenecks.flaggedJobs.map((bj: any) => (
              <div key={bj.id} className="small">
                <strong className="mono">{bj.job_number}</strong> ({bj.order_number}): {bj.bottleneck_reason || 'Hold / Delay detected'}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="row g-3 mb-4">
        {machines.map((m) => (
          <div key={m.id} className="col-md-6 col-xl-3">
            <div className="erp-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="mono small text-muted">{m.machine_code}</span>
                <StatusBadge status={m.status} />
              </div>
              <div className="fw-semibold small mb-2 d-flex align-items-center gap-1"><Cpu size={14} /> {m.name}</div>
              <div className="progress mb-1" style={{ height: '6px' }}>
                <div className="progress-bar bg-success" style={{ width: `${m.utilization_pct}%` }} />
              </div>
              <div className="small text-muted">Utilization: {m.utilization_pct}% | Cap: {m.capacity_per_hour}/hr</div>
            </div>
          </div>
        ))}
      </div>

      <div className="erp-card p-3 mb-4">
        <h6 className="fw-bold mb-3">Active Production Job Cards</h6>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr><th>Job #</th><th>Order #</th><th>Batch</th><th>Priority</th><th>Stage</th><th>Progress</th><th>Status</th></tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td className="mono fw-semibold">{j.job_number}</td>
                  <td className="mono">{j.order_number}</td>
                  <td className="mono small">{j.batch_number}</td>
                  <td><span className={`badge ${j.priority === 'high' || j.priority === 'urgent' ? 'bg-danger' : 'bg-secondary'}`}>{j.priority}</span></td>
                  <td className="small">{j.current_stage}</td>
                  <td className="small">{j.completed_stages_count}/{j.total_stages_count} stages ({j.completed_qty}/{j.planned_qty} pcs)</td>
                  <td><StatusBadge status={j.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {hasPermission('production.write') && (
        <div className="row g-3">
          <div className="col-lg-5">
            <form onSubmit={createSchedule} className="erp-card p-3">
              <h6 className="fw-bold mb-3 d-flex align-items-center gap-1"><CalendarPlus size={16} /> Allocate Machine &amp; Shift</h6>
              <div className="mb-2">
                <label className="form-label small">Production Job</label>
                <select className="form-select form-select-sm" value={schedForm.productionJobId} onChange={(e) => setSchedForm({ ...schedForm, productionJobId: e.target.value })} required>
                  <option value="">Select Job...</option>
                  {jobs.map((j) => <option key={j.id} value={j.id}>{j.job_number} ({j.order_number})</option>)}
                </select>
              </div>
              <div className="mb-2">
                <label className="form-label small">Machine</label>
                <select className="form-select form-select-sm" value={schedForm.machineId} onChange={(e) => setSchedForm({ ...schedForm, machineId: e.target.value })} required>
                  <option value="">Select Machine...</option>
                  {machines.map((m) => <option key={m.id} value={m.id}>{m.machine_code} - {m.name}</option>)}
                </select>
              </div>
              <div className="mb-2">
                <label className="form-label small">Operator / Shift</label>
                <div className="row g-2">
                  <div className="col-6">
                    <select className="form-select form-select-sm" value={schedForm.employeeId} onChange={(e) => setSchedForm({ ...schedForm, employeeId: e.target.value })}>
                      <option value="">Operator...</option>
                      {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <select className="form-select form-select-sm" value={schedForm.shiftName} onChange={(e) => setSchedForm({ ...schedForm, shiftName: e.target.value })}>
                      <option>Shift A (06:00-14:00)</option>
                      <option>Shift B (14:00-22:00)</option>
                      <option>Shift C (22:00-06:00)</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="row g-2 mb-3">
                <div className="col-6"><label className="form-label small">Start</label><input type="datetime-local" className="form-control form-control-sm" value={schedForm.scheduledStart} onChange={(e) => setSchedForm({ ...schedForm, scheduledStart: e.target.value })} required /></div>
                <div className="col-6"><label className="form-label small">End</label><input type="datetime-local" className="form-control form-control-sm" value={schedForm.scheduledEnd} onChange={(e) => setSchedForm({ ...schedForm, scheduledEnd: e.target.value })} required /></div>
              </div>
              <button type="submit" className="btn btn-pcb-primary btn-sm">Schedule Machine</button>
            </form>
          </div>
          <div className="col-lg-7">
            <div className="erp-card p-3 h-100">
              <h6 className="fw-bold mb-3">Scheduled Machine Allocations</h6>
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead><tr><th>Job</th><th>Machine</th><th>Operator</th><th>Shift</th><th>Status</th></tr></thead>
                  <tbody>
                    {schedules.map((s) => (
                      <tr key={s.id}>
                        <td className="mono">{s.job_number}</td>
                        <td className="small">{s.machine_code} - {s.machine_name}</td>
                        <td className="small">{s.employee_name || '-'}</td>
                        <td className="small">{s.shift_name}</td>
                        <td><StatusBadge status={s.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
