import React, { useEffect, useState } from 'react';
import { FileDown, Plus, CreditCard } from 'lucide-react';
import { apiClient } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function FinancePage() {
  const { hasPermission } = useAuth();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [customers, setCustomers] = useState<any[]>([]);
  const [tab, setTab] = useState<'invoices' | 'payments' | 'expenses'>('invoices');
  const [showInvForm, setShowInvForm] = useState(false);
  const [invForm, setInvForm] = useState({ invoiceType: 'GST', customerId: '', subtotal: 25000, gstRate: 18 });

  const loadData = () => {
    apiClient.get('/finance/invoices').then((r) => setInvoices(r.data.data || []));
    apiClient.get('/finance/payments').then((r) => setPayments(r.data.data || [])).catch(() => {});
    apiClient.get('/finance/expenses').then((r) => setExpenses(r.data.data || [])).catch(() => {});
    apiClient.get('/finance/summary').then((r) => setSummary(r.data.data || {})).catch(() => {});
    if (hasPermission('customers.read')) {
      apiClient.get('/customers').then((r) => setCustomers(r.data.data || [])).catch(() => {});
    }
  };

  useEffect(() => { loadData(); }, []);

  const createInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/finance/invoices', invForm);
    setShowInvForm(false);
    loadData();
  };

  const recordFullPayment = async (inv: any) => {
    await apiClient.post('/finance/payments', {
      paymentDirection: 'incoming',
      invoiceId: inv.id,
      customerId: inv.customer_id,
      amount: Number(inv.balance_due),
      paymentMethod: 'NEFT/RTGS',
      referenceNumber: `UTR-${Date.now().toString().slice(-8)}`,
    });
    loadData();
  };

  const downloadPdf = async (inv: any) => {
    const res = await apiClient.get(`/finance/invoices/${inv.id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${inv.invoice_number}.pdf`;
    link.click();
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="fw-bold mb-0">Finance, GST Invoicing &amp; P&amp;L</h4>
          <small className="text-muted">GST/Proforma invoices, payment collection, outstanding balances, expenses &amp; cost per PCB</small>
        </div>
        {hasPermission('finance.write') && (
          <button className="btn btn-pcb-primary d-flex align-items-center gap-1" onClick={() => setShowInvForm(!showInvForm)}>
            <Plus size={16} /> Generate Invoice
          </button>
        )}
      </div>

      {hasPermission('finance.write') && (
        <div className="row g-3 mb-3">
          <div className="col-md-3"><div className="kpi-card"><div className="small text-muted">Total Billed</div><div className="fs-5 fw-bold">₹{Number(summary.totalBilled || 0).toLocaleString()}</div></div></div>
          <div className="col-md-3"><div className="kpi-card" style={{ borderLeftColor: '#10b981' }}><div className="small text-muted">Collected</div><div className="fs-5 fw-bold">₹{Number(summary.totalCollected || 0).toLocaleString()}</div></div></div>
          <div className="col-md-3"><div className="kpi-card" style={{ borderLeftColor: '#ef4444' }}><div className="small text-muted">Receivables</div><div className="fs-5 fw-bold">₹{Number(summary.totalReceivables || 0).toLocaleString()}</div></div></div>
          <div className="col-md-3"><div className="kpi-card" style={{ borderLeftColor: '#2563eb' }}><div className="small text-muted">Profit Margin / Cost per PCB</div><div className="fs-5 fw-bold">{summary.profitMarginPct || 0}% (₹{summary.avgCostPerPcb || 0})</div></div></div>
        </div>
      )}

      {showInvForm && (
        <form onSubmit={createInvoice} className="erp-card p-3 mb-3">
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label small">Customer</label>
              <select className="form-select" value={invForm.customerId} onChange={(e) => setInvForm({ ...invForm, customerId: e.target.value })} required>
                <option value="">Select Customer...</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small">Invoice Type</label>
              <select className="form-select" value={invForm.invoiceType} onChange={(e) => setInvForm({ ...invForm, invoiceType: e.target.value })}>
                <option value="GST">GST Invoice</option><option value="Proforma">Proforma Invoice</option>
              </select>
            </div>
            <div className="col-md-3"><label className="form-label small">Taxable Subtotal (INR)</label><input type="number" className="form-control" value={invForm.subtotal} onChange={(e) => setInvForm({ ...invForm, subtotal: Number(e.target.value) })} /></div>
            <div className="col-md-2"><label className="form-label small">GST %</label><input type="number" className="form-control" value={invForm.gstRate} onChange={(e) => setInvForm({ ...invForm, gstRate: Number(e.target.value) })} /></div>
          </div>
          <button type="submit" className="btn btn-pcb-primary btn-sm mt-3">Create Invoice</button>
        </form>
      )}

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item"><button className={`nav-link ${tab === 'invoices' ? 'active' : ''}`} onClick={() => setTab('invoices')}>Invoices</button></li>
        {hasPermission('finance.write') && (
          <>
            <li className="nav-item"><button className={`nav-link ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>Payments</button></li>
            <li className="nav-item"><button className={`nav-link ${tab === 'expenses' ? 'active' : ''}`} onClick={() => setTab('expenses')}>Expenses</button></li>
          </>
        )}
      </ul>

      <div className="erp-card p-3">
        {tab === 'invoices' && (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead><tr><th>Invoice #</th><th>Type</th><th>Customer</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.id}>
                    <td className="mono fw-semibold">{i.invoice_number}</td>
                    <td>{i.invoice_type}</td>
                    <td>{i.customer_name}</td>
                    <td>₹{Number(i.total_amount).toLocaleString()}</td>
                    <td>₹{Number(i.paid_amount).toLocaleString()}</td>
                    <td className="fw-semibold">₹{Number(i.balance_due).toLocaleString()}</td>
                    <td><StatusBadge status={i.status} /></td>
                    <td className="d-flex gap-1">
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => downloadPdf(i)}><FileDown size={14} /> PDF</button>
                      {hasPermission('finance.write') && Number(i.balance_due) > 0 && (
                        <button className="btn btn-sm btn-success" onClick={() => recordFullPayment(i)}><CreditCard size={14} /> Collect</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'payments' && (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead><tr><th>Payment #</th><th>Invoice #</th><th>Customer</th><th>Method</th><th>Ref</th><th>Amount</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="mono fw-semibold">{p.payment_number}</td>
                    <td className="mono">{p.invoice_number || '-'}</td>
                    <td>{p.customer_name || p.supplier_name || '-'}</td>
                    <td>{p.payment_method}</td>
                    <td className="mono small">{p.reference_number}</td>
                    <td className="fw-semibold">₹{Number(p.amount).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'expenses' && (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead><tr><th>Expense #</th><th>Category</th><th>Description</th><th>Vendor</th><th>Amount</th></tr></thead>
              <tbody>
                {expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="mono fw-semibold">{ex.expense_number}</td>
                    <td>{ex.category}</td>
                    <td>{ex.description}</td>
                    <td>{ex.vendor_name}</td>
                    <td className="fw-semibold">₹{Number(ex.amount).toLocaleString()}</td>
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
