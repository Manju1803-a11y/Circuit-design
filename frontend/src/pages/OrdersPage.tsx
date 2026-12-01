import React, { useEffect, useState } from 'react';
import { Eye, GitBranch } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function OrdersPage() {
  const { hasPermission } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [revNotes, setRevNotes] = useState('');
  const [revQty, setRevQty] = useState('');

  const loadOrders = () => {
    apiClient.get('/orders').then((r) => setOrders(r.data.data || []));
  };

  useEffect(() => { loadOrders(); }, []);

  const viewDetails = async (id: number) => {
    const res = await apiClient.get(`/orders/${id}`);
    setSelectedOrder(res.data.data);
  };

  const reviseOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    await apiClient.post(`/orders/${selectedOrder.id}/revise`, {
      quantity: revQty ? Number(revQty) : undefined,
      changeSummary: revNotes,
    });
    setRevNotes('');
    setRevQty('');
    viewDetails(selectedOrder.id);
    loadOrders();
  };

  return (
    <div>
      <div className="mb-3">
        <h4 className="fw-bold mb-0">Sales Orders &amp; Order Traceability</h4>
        <small className="text-muted">Full traceability from Customer PO to Production Job, Engineering DFM, Dispatch &amp; GST Invoices</small>
      </div>

      <div className="row g-3">
        <div className={selectedOrder ? 'col-lg-7' : 'col-12'}>
          <div className="erp-card p-3">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr><th>Order #</th><th>Customer</th><th>Job #</th><th>Stage</th><th>Qty</th><th>Total</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="mono fw-semibold">{o.order_number} <span className="badge bg-light text-dark">Rev {o.revision}</span></td>
                      <td>{o.customer_name}</td>
                      <td className="mono small">{o.job_number || '-'}</td>
                      <td className="small">{o.current_stage || '-'}</td>
                      <td>{o.quantity}</td>
                      <td>₹{Number(o.total_amount).toLocaleString()}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td>
                        <button className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1" onClick={() => viewDetails(o.id)}>
                          <Eye size={14} /> Track
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {selectedOrder && (
          <div className="col-lg-5">
            <div className="erp-card p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="fw-bold mb-0 mono">{selectedOrder.order_number} (Rev {selectedOrder.revision})</h6>
                <button className="btn btn-sm btn-close" onClick={() => setSelectedOrder(null)} />
              </div>
              <div className="small text-muted mb-3">
                Customer PO: <strong>{selectedOrder.customer_po_number}</strong> | Promised: {String(selectedOrder.promised_delivery_date || '').slice(0, 10)}
              </div>

              <div className="mb-3">
                <div className="small fw-semibold">Production Jobs</div>
                {(selectedOrder.productionJobs || []).map((j: any) => (
                  <div key={j.id} className="stage-pill mt-1 small">
                    <div className="d-flex justify-content-between">
                      <strong className="mono">{j.job_number} ({j.batch_number})</strong>
                      <StatusBadge status={j.status} />
                    </div>
                    <div className="text-muted mt-1">Stage: {j.current_stage} | Completed: {j.completed_qty}/{j.planned_qty}</div>
                  </div>
                ))}
              </div>

              <div className="mb-3">
                <div className="small fw-semibold">Order Revision History</div>
                {(selectedOrder.revisions || []).map((r: any) => (
                  <div key={r.id} className="small border-bottom py-1">
                    <strong>Rev {r.revision_number}:</strong> {r.change_summary}
                  </div>
                ))}
              </div>

              {hasPermission('orders.write') && (
                <form onSubmit={reviseOrder} className="border-top pt-2">
                  <div className="small fw-semibold mb-2 d-flex align-items-center gap-1"><GitBranch size={14} /> Create Revision</div>
                  <div className="row g-2">
                    <div className="col-4"><input type="number" className="form-control form-control-sm" placeholder="New Qty" value={revQty} onChange={(e) => setRevQty(e.target.value)} /></div>
                    <div className="col-8"><input className="form-control form-control-sm" placeholder="Change summary..." value={revNotes} onChange={(e) => setRevNotes(e.target.value)} required /></div>
                  </div>
                  <button type="submit" className="btn btn-sm btn-pcb-navy mt-2">Save Revision</button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
