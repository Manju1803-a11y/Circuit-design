import React, { useEffect, useState } from 'react';
import { QrCode, Truck, Plus, CheckCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function DispatchPage() {
  const { hasPermission } = useAuth();
  const [dispatches, setDispatches] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [qrPreview, setQrPreview] = useState<{ dispatchNumber: string; barcodeValue: string; qrDataUrl: string } | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ salesOrderId: '', boxCount: 1, totalWeightKg: 2.5, courierName: 'BlueDart Priority', trackingNumber: '' });

  const loadData = () => {
    apiClient.get('/dispatch').then((r) => setDispatches(r.data.data || []));
    apiClient.get('/orders').then((r) => setOrders(r.data.data || []));
  };

  useEffect(() => { loadData(); }, []);

  const createDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/dispatch', form);
    setShowAdd(false);
    loadData();
  };

  const viewQr = async (id: number) => {
    const res = await apiClient.get(`/dispatch/${id}/qrcode`);
    setQrPreview(res.data.data);
  };

  const updateStatus = async (id: number, status: string) => {
    await apiClient.patch(`/dispatch/${id}/status`, { status });
    loadData();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">Dispatch, Packing &amp; Logistics</h4>
          <small className="text-muted">Delivery challans, QR/barcode labels, courier tracking &amp; Proof of Delivery</small>
        </div>
        {hasPermission('dispatch.write') && (
          <button className="btn btn-pcb-primary d-flex align-items-center gap-1" onClick={() => setShowAdd(!showAdd)}>
            <Plus size={16} /> New Packing &amp; Dispatch
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={createDispatch} className="erp-card p-3 mb-4">
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small">Sales Order</label>
              <select className="form-select" value={form.salesOrderId} onChange={(e) => setForm({ ...form, salesOrderId: e.target.value })} required>
                <option value="">Select Order...</option>
                {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number} — {o.customer_name}</option>)}
              </select>
            </div>
            <div className="col-md-2"><label className="form-label small">Boxes</label><input type="number" className="form-control" value={form.boxCount} onChange={(e) => setForm({ ...form, boxCount: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">Weight (kg)</label><input type="number" step="0.1" className="form-control" value={form.totalWeightKg} onChange={(e) => setForm({ ...form, totalWeightKg: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">Courier</label><input className="form-control" value={form.courierName} onChange={(e) => setForm({ ...form, courierName: e.target.value })} /></div>
            <div className="col-md-2"><label className="form-label small">AWB / Tracking #</label><input className="form-control" value={form.trackingNumber} onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })} /></div>
          </div>
          <button type="submit" className="btn btn-pcb-primary btn-sm mt-3">Generate Challan &amp; QR</button>
        </form>
      )}

      <div className="row g-3">
        <div className={qrPreview ? 'col-lg-8' : 'col-12'}>
          <div className="erp-card p-3">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead><tr><th>Dispatch / Challan</th><th>Order #</th><th>Customer</th><th>Courier / AWB</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {dispatches.map((d) => (
                    <tr key={d.id}>
                      <td className="mono small"><strong>{d.dispatch_number}</strong><br />{d.challan_number}</td>
                      <td className="mono">{d.order_number}</td>
                      <td>{d.customer_name}</td>
                      <td className="small">{d.courier_name || '-'}<br /><span className="mono">{d.tracking_number || ''}</span></td>
                      <td><StatusBadge status={d.status} /></td>
                      <td className="d-flex gap-1">
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => viewQr(d.id)}><QrCode size={14} /> QR</button>
                        {hasPermission('dispatch.write') && d.status === 'packing' && (
                          <button className="btn btn-sm btn-outline-primary" onClick={() => updateStatus(d.id, 'dispatched')}><Truck size={14} /> Dispatch</button>
                        )}
                        {hasPermission('dispatch.write') && (d.status === 'dispatched' || d.status === 'in_transit') && (
                          <button className="btn btn-sm btn-success" onClick={() => updateStatus(d.id, 'delivered')}><CheckCircle size={14} /> Mark Delivered</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {qrPreview && (
          <div className="col-lg-4">
            <div className="erp-card p-3 text-center">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong className="mono">{qrPreview.dispatchNumber}</strong>
                <button className="btn-close btn-sm" onClick={() => setQrPreview(null)} />
              </div>
              <img src={qrPreview.qrDataUrl} alt="Dispatch QR Code" className="img-fluid mb-2" style={{ maxWidth: '200px' }} />
              <div className="mono small fw-semibold">{qrPreview.barcodeValue}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
