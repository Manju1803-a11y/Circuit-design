import { useEffect, useState } from 'react';
import { Play, CheckCircle2 } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function PcbAssemblyPage() {
  const { hasPermission } = useAuth();
  const [stages, setStages] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const loadStages = () => {
    apiClient.get('/assembly/stages').then((r) => setStages(r.data.data || []));
  };

  useEffect(() => { loadStages(); }, []);

  const updateStage = async (s: any, nextStatus: string) => {
    const inputQty = s.input_qty || s.planned_qty || 100;
    await apiClient.patch(`/assembly/stages/${s.id}`, {
      status: nextStatus,
      inputQty,
      outputQty: nextStatus === 'completed' ? inputQty : s.output_qty,
      rejectedQty: s.rejected_qty || 0,
    });
    setMsg(`PCBA stage "${s.stage_name}" updated to ${nextStatus}.`);
    loadStages();
  };

  return (
    <div>
      <div className="mb-3">
        <h4 className="fw-bold mb-0">PCB Assembly (PCBA — SMT &amp; THT)</h4>
        <small className="text-muted">Component kitting, solder paste printing, SPI, SMT pick-and-place, reflow, AOI, wave soldering, rework &amp; final inspection</small>
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}

      <div className="erp-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr><th>Job #</th><th>Order #</th><th>Step</th><th>Assembly Stage</th><th>In / Out / Rej</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {stages.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-muted py-4">No PCBA assembly stages queued yet. Approve an assembly quotation to initialize PCBA stages.</td></tr>
              ) : (
                stages.map((s) => (
                  <tr key={s.id}>
                    <td className="mono fw-semibold">{s.job_number}</td>
                    <td className="mono">{s.order_number}</td>
                    <td className="mono">{s.stage_order}</td>
                    <td className="fw-semibold">{s.stage_name}</td>
                    <td className="mono small">{s.input_qty} / {s.output_qty} / {s.rejected_qty}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      {hasPermission('production.write') && s.status !== 'completed' && (
                        <div className="d-flex gap-1">
                          {s.status === 'pending' && (
                            <button className="btn btn-sm btn-outline-primary" onClick={() => updateStage(s, 'in_progress')}><Play size={13} /> Start</button>
                          )}
                          <button className="btn btn-sm btn-success" onClick={() => updateStage(s, 'completed')}><CheckCircle2 size={13} /> Complete</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
