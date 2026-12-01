import { useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area, Legend
} from 'recharts';
import { Link } from 'react-router-dom';
import { ShoppingBag, Factory, CheckCircle2, AlertTriangle, Cpu, ShieldCheck, IndianRupee, Boxes } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/reports/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard data'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-4 text-center">Loading live ERP dashboard...</div>;
  if (error) return <div className="alert alert-danger">{error}</div>;

  const k = data?.kpis || {};
  const isCustomer = user?.roleSlug === 'customer';

  const cards: Array<{ label: string; value: string | number; sub?: string; icon: React.ReactNode; color: string }> = isCustomer
    ? [
        { label: 'Your Total Orders', value: k.total_orders ?? 0, icon: <ShoppingBag size={20} />, color: '#0d9488' },
        { label: 'In Production', value: k.orders_in_production ?? 0, icon: <Factory size={20} />, color: '#2563eb' },
        { label: 'Completed / Dispatched', value: k.completed_orders ?? 0, icon: <CheckCircle2 size={20} />, color: '#10b981' },
        { label: 'Outstanding Balance', value: `₹${Number(k.outstanding_receivables || 0).toLocaleString()}`, icon: <IndianRupee size={20} />, color: '#f59e0b' },
      ]
    : [
        { label: 'Total Orders', value: k.total_orders ?? 0, sub: `${k.total_pcb_units ?? 0} PCB units`, icon: <ShoppingBag size={20} />, color: '#0d9488' },
        { label: 'In Production', value: k.orders_in_production ?? 0, sub: `On-Time: ${k.on_time_delivery_pct ?? 100}%`, icon: <Factory size={20} />, color: '#2563eb' },
        { label: 'Machine Utilization', value: `${k.avg_utilization_pct ?? 0}%`, sub: `${k.running_machines ?? 0}/${k.total_machines ?? 0} running`, icon: <Cpu size={20} />, color: '#10b981' },
        { label: 'QC Rejection Rate', value: `${k.rejection_rate_pct ?? 0}%`, sub: `${k.total_passed ?? 0} passed`, icon: <ShieldCheck size={20} />, color: '#ef4444' },
        { label: 'Low Stock Alerts', value: k.low_stock_alerts ?? 0, sub: `Valuation: ₹${Number(k.inventory_valuation || 0).toLocaleString()}`, icon: <Boxes size={20} />, color: '#f59e0b' },
        { label: 'Total Revenue', value: `₹${Number(k.total_revenue || 0).toLocaleString()}`, sub: `Collected: ₹${Number(k.collected_amount || 0).toLocaleString()}`, icon: <IndianRupee size={20} />, color: '#10b981' },
      ];

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h4 className="fw-bold mb-0">
            {isCustomer ? 'Customer Portal Overview' : `${user?.roleName} Dashboard`}
          </h4>
          <small className="text-muted">Real-time operational telemetry across PCB Fabrication, Assembly, QC &amp; Finance</small>
        </div>
        <div className="d-flex gap-2">
          {!isCustomer && (
            <Link to="/ai-assistant" className="btn btn-sm btn-pcb-primary">
              Ask AI Operations Analyst
            </Link>
          )}
          <Link to="/orders" className="btn btn-sm btn-outline-secondary">
            View All Orders
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        {cards.map((c) => (
          <div key={c.label} className={isCustomer ? 'col-md-6 col-xl-3' : 'col-md-6 col-xl-4'}>
            <div className="kpi-card" style={{ borderLeftColor: c.color }}>
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="text-muted small fw-semibold">{c.label}</div>
                  <div className="fs-4 fw-bold mt-1">{c.value}</div>
                  {c.sub && <div className="small text-muted mt-1">{c.sub}</div>}
                </div>
                <div className="p-2 rounded-3" style={{ backgroundColor: `${c.color}18`, color: c.color }}>
                  {c.icon}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="erp-card p-3 h-100">
            <h6 className="fw-bold mb-3">14-Stage Fabrication &amp; Assembly Pipeline</h6>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={data?.stageBreakdown || []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="stage_name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="active" name="In Progress" fill="#0d9488" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="erp-card p-3 h-100">
            <h6 className="fw-bold mb-3">Revenue vs Payment Collection (INR)</h6>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <AreaChart data={data?.revenueSeries || []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" name="Invoiced" stroke="#0b192c" fill="#0d9488" fillOpacity={0.22} />
                  <Area type="monotone" dataKey="collected" name="Collected" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="erp-card p-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold mb-0">Recent Production &amp; Sales Orders</h6>
          {k.low_stock_alerts > 0 && !isCustomer && (
            <Link to="/inventory" className="badge bg-warning text-dark text-decoration-none d-flex align-items-center gap-1">
              <AlertTriangle size={13} /> {k.low_stock_alerts} Low Stock Alerts
            </Link>
          )}
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Qty</th>
                <th>Current Stage</th>
                <th>Promised Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentOrders || []).map((o: any) => (
                <tr key={o.id}>
                  <td className="mono fw-semibold">{o.order_number}</td>
                  <td>{o.customer_name}</td>
                  <td>{o.quantity} pcs</td>
                  <td>{o.current_stage || 'Scheduled'}</td>
                  <td>{o.promised_delivery_date ? String(o.promised_delivery_date).slice(0, 10) : '-'}</td>
                  <td>₹{Number(o.total_amount).toLocaleString()}</td>
                  <td><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
