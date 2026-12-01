import React, { useEffect, useState } from 'react';
import { Plus, ArrowDownUp, AlertTriangle } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function InventoryPage() {
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [batches, setBatches] = useState<any[]>([]);
  const [prs, setPrs] = useState<any[]>([]);
  const [tab, setTab] = useState<'stock' | 'batches' | 'prs'>('stock');
  const [showTx, setShowTx] = useState(false);
  const [txForm, setTxForm] = useState({ inventoryItemId: '', transactionType: 'stock_in', quantity: 10, notes: '' });
  const [msg, setMsg] = useState('');

  const loadData = () => {
    apiClient.get('/inventory/items').then((r) => {
      setItems(r.data.data || []);
      setSummary(r.data.summary || {});
    });
    apiClient.get('/inventory/batches').then((r) => setBatches(r.data.data || []));
    apiClient.get('/inventory/purchase-requests').then((r) => setPrs(r.data.data || []));
  };

  useEffect(() => { loadData(); }, []);

  const submitTx = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/inventory/transactions', txForm);
    setShowTx(false);
    setMsg('Inventory stock transaction recorded with batch traceability.');
    loadData();
  };

  const approvePr = async (id: number, status: string) => {
    await apiClient.patch(`/inventory/purchase-requests/${id}/status`, { status });
    loadData();
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold mb-0">Inventory &amp; Material Management</h4>
          <small className="text-muted">Laminates, copper sheets, chemicals, SMD components, batch traceability &amp; purchase requests</small>
        </div>
        {hasPermission('inventory.write') && (
          <button className="btn btn-pcb-primary d-flex align-items-center gap-1" onClick={() => setShowTx(!showTx)}>
            <ArrowDownUp size={15} /> Stock In / Out
          </button>
        )}
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-4"><div className="kpi-card"><div className="small text-muted">Total Inventory Valuation</div><div className="fs-4 fw-bold">₹{Number(summary.total_valuation || 0).toLocaleString()}</div></div></div>
        <div className="col-md-4"><div className="kpi-card" style={{ borderLeftColor: '#f59e0b' }}><div className="small text-muted">Low Stock Alerts</div><div className="fs-4 fw-bold">{summary.low_stock_count || 0}</div></div></div>
        <div className="col-md-4"><div className="kpi-card" style={{ borderLeftColor: '#10b981' }}><div className="small text-muted">Active Material Batches</div><div className="fs-4 fw-bold">{batches.length}</div></div></div>
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}

      {showTx && (
        <form onSubmit={submitTx} className="erp-card p-3 mb-3">
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small">Material / Component</label>
              <select className="form-select" value={txForm.inventoryItemId} onChange={(e) => setTxForm({ ...txForm, inventoryItemId: e.target.value })} required>
                <option value="">Select SKU...</option>
                {items.map((i) => <option key={i.id} value={i.id}>{i.sku} — {i.name}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small">Transaction Type</label>
              <select className="form-select" value={txForm.transactionType} onChange={(e) => setTxForm({ ...txForm, transactionType: e.target.value })}>
                <option value="stock_in">Stock In (GRN)</option>
                <option value="stock_out">Stock Out (Issue)</option>
                <option value="wastage">Material Wastage</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Quantity</label>
              <input type="number" step="0.01" className="form-control" value={txForm.quantity} onChange={(e) => setTxForm({ ...txForm, quantity: Number(e.target.value) })} required />
            </div>
            <div className="col-md-3">
              <label className="form-label small">Notes</label>
              <input className="form-control" value={txForm.notes} onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-pcb-primary btn-sm mt-3">Commit Transaction</button>
        </form>
      )}

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item"><button className={`nav-link ${tab === 'stock' ? 'active' : ''}`} onClick={() => setTab('stock')}>Stock Items</button></li>
        <li className="nav-item"><button className={`nav-link ${tab === 'batches' ? 'active' : ''}`} onClick={() => setTab('batches')}>Batch / Lot Traceability</button></li>
        <li className="nav-item"><button className={`nav-link ${tab === 'prs' ? 'active' : ''}`} onClick={() => setTab('prs')}>Purchase Requests</button></li>
      </ul>

      <div className="erp-card p-3">
        {tab === 'stock' && (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead><tr><th>SKU</th><th>Material / Component</th><th>Category</th><th>Available</th><th>Reserved</th><th>Min Level</th><th>Value</th></tr></thead>
              <tbody>
                {items.map((i) => {
                  const isLow = Number(i.available_stock) <= Number(i.minimum_stock);
                  return (
                    <tr key={i.id}>
                      <td className="mono fw-semibold">{i.sku}</td>
                      <td>
                        {i.name}
                        {isLow && <span className="badge bg-danger ms-2"><AlertTriangle size={11} /> Reorder</span>}
                      </td>
                      <td className="small text-uppercase">{i.category}</td>
                      <td className="fw-semibold">{i.available_stock} {i.unit}</td>
                      <td>{i.reserved_stock}</td>
                      <td>{i.minimum_stock}</td>
                      <td>₹{Number(i.stock_value).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'batches' && (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead><tr><th>Batch #</th><th>Lot #</th><th>Item</th><th>Supplier</th><th>Remaining / Received</th><th>IQC Status</th></tr></thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="mono fw-semibold">{b.batch_number}</td>
                    <td className="mono">{b.lot_number}</td>
                    <td>{b.item_name}</td>
                    <td>{b.supplier_name || '-'}</td>
                    <td>{b.remaining_qty} / {b.received_qty}</td>
                    <td><StatusBadge status={b.qc_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'prs' && (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead><tr><th>PR #</th><th>Item</th><th>Qty</th><th>Est. Cost</th><th>Needed By</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {prs.map((p) => (
                  <tr key={p.id}>
                    <td className="mono fw-semibold">{p.pr_number}</td>
                    <td>{p.item_name}</td>
                    <td>{p.requested_qty}</td>
                    <td>₹{Number(p.estimated_cost).toLocaleString()}</td>
                    <td>{p.needed_by ? String(p.needed_by).slice(0, 10) : '-'}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      {hasPermission('inventory.write') && p.status === 'pending' && (
                        <button className="btn btn-sm btn-outline-success" onClick={() => approvePr(p.id, 'approved')}>
                          <Plus size={13} /> Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
