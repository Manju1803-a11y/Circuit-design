import { useEffect, useState } from 'react';
import { Play, CheckCircle2, PauseCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function PcbFabricationPage() {
  const { hasPermission } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [stages, setStages] = useState<any[]>([]);
  const [machines, setMachines] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const loadStages = (jobId?: string) => {
    const q = jobId ? `?jobId=${jobId}` : '';
    apiClient.get(`/fabrication/stages${q}`).then((r) => setStages(r.data.data || []));
  };

  useEffect(() => {
    apiClient.get('/production/jobs').then((r) => {
      const jList = r.data.data || [];
      setJobs(jList);
      if (jList.length > 0) {
        setSelectedJobId(String(jList[0].id));
        loadStages(String(jList[0].id));
      }
    });
    apiClient.get('/production/machines').then((r) => setMachines(r.data.data || []));
    apiClient.get('/production/employees').then((r) => setEmployees(r.data.data || []));
  }, []);

  const updateStage = async (stage: any, nextStatus: string) => {
    const rejected = nextStatus === 'completed' ? Number(stage.rejected_qty || 0) : stage.rejected_qty;
    const inputQty = stage.input_qty || stage.planned_qty || 50;
    await apiClient.patch(`/fabrication/stages/${stage.id}`, {
      status: nextStatus,
      machineId: stage.machine_id || machines[0]?.id || null,
      operatorId: stage.operator_id || employees[0]?.id || null,
      inputQty,
      outputQty: nextStatus === 'completed' ? Math.max(0, inputQty - rejected) : stage.output_qty,
      rejectedQty: rejected,
    });
    setMsg(`Updated stage "${stage.stage_name}" to ${nextStatus.toUpperCase()}.`);
    loadStages(selectedJobId);
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold mb-0">14-Stage PCB Fabrication Workflow</h4>
          <small className="text-muted">Live shop-floor execution tracking from Gerber verification through Electrical Testing &amp; Final Inspection</small>
        </div>
        <select
          className="form-select"
          style={{ maxWidth: '280px' }}
          value={selectedJobId}
          onChange={(e) => {
            setSelectedJobId(e.target.value);
            loadStages(e.target.value);
          }}
        >
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.job_number} — {j.order_number}</option>
          ))}
        </select>
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}

      <div className="erp-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>#</th>
                <th>Fabrication Stage</th>
                <th>Machine</th>
                <th>Operator</th>
                <th>In / Out / Rej</th>
                <th>Rejection %</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {stages.map((s) => (
                <tr key={s.id}>
                  <td className="mono fw-bold">{s.stage_order}</td>
                  <td className="fw-semibold">{s.stage_name}</td>
                  <td className="small">{s.machine_name || 'Unassigned'}</td>
                  <td className="small">{s.operator_name || 'Unassigned'}</td>
                  <td className="mono small">{s.input_qty} / {s.output_qty} / <span className="text-danger">{s.rejected_qty}</span></td>
                  <td className="mono small">{s.rejection_rate}%</td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>
                    {hasPermission('production.write') && (
                      <div className="d-flex gap-1">
                        {s.status === 'pending' && (
                          <button className="btn btn-sm btn-outline-primary" onClick={() => updateStage(s, 'in_progress')} title="Start Stage">
                            <Play size={13} /> Start
                          </button>
                        )}
                        {s.status !== 'completed' && (
                          <button className="btn btn-sm btn-success" onClick={() => updateStage(s, 'completed')} title="Complete Stage">
                            <CheckCircle2 size={13} /> Complete
                          </button>
                        )}
                        {s.status === 'in_progress' && (
                          <button className="btn btn-sm btn-outline-warning" onClick={() => updateStage(s, 'on_hold')} title="Hold Stage">
                            <PauseCircle size={13} />
                          </button>
                        )}
                      </div>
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
