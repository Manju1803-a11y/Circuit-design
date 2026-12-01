import React, { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Inbox, Users, FileSpreadsheet, ShoppingBag, Cpu, Target,
  CalendarClock, Layers, CircuitBoard, Boxes, ShieldCheck, Activity,
  Truck, IndianRupee, BarChart3, Sparkles, Settings, Bell, Sun, Moon, LogOut, Menu, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiClient } from '../api/client';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  perm?: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
  { to: '/sales-workspace', label: 'Sales Workspace', icon: <Target size={17} />, perm: 'sales.read' },
  { to: '/enquiries', label: 'Enquiries', icon: <Inbox size={17} />, perm: 'enquiries.read' },
  { to: '/customers', label: 'Customers', icon: <Users size={17} />, perm: 'customers.read' },
  { to: '/quotations', label: 'Quotations', icon: <FileSpreadsheet size={17} />, perm: 'quotations.read' },
  { to: '/orders', label: 'Orders', icon: <ShoppingBag size={17} />, perm: 'orders.read' },
  { to: '/engineering', label: 'Engineering', icon: <Cpu size={17} />, perm: 'engineering.read' },
  { to: '/production-planning', label: 'Production Planning', icon: <CalendarClock size={17} />, perm: 'production.read' },
  { to: '/pcb-fabrication', label: 'PCB Fabrication', icon: <Layers size={17} />, perm: 'production.read' },
  { to: '/pcb-assembly', label: 'PCB Assembly', icon: <CircuitBoard size={17} />, perm: 'production.read' },
  { to: '/inventory', label: 'Inventory', icon: <Boxes size={17} />, perm: 'inventory.read' },
  { to: '/quality-control', label: 'Quality Control', icon: <ShieldCheck size={17} />, perm: 'quality.read' },
  { to: '/testing', label: 'Testing', icon: <Activity size={17} />, perm: 'quality.read' },
  { to: '/dispatch', label: 'Dispatch', icon: <Truck size={17} />, perm: 'dispatch.read' },
  { to: '/finance', label: 'Finance', icon: <IndianRupee size={17} />, perm: 'finance.read' },
  { to: '/reports', label: 'Reports', icon: <BarChart3 size={17} />, perm: 'reports.read' },
  { to: '/ai-assistant', label: 'AI Assistant', icon: <Sparkles size={17} />, perm: 'ai.use' },
  { to: '/settings', label: 'Settings', icon: <Settings size={17} /> },
];

export function Layout() {
  const { user, logout, hasPermission } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<Array<{ id: number; title: string; message: string; is_read: boolean }>>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  const loadNotifications = () => {
    apiClient
      .get('/notifications')
      .then((res) => {
        setNotifications(res.data.data || []);
        setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const baseVisibleNav = NAV_ITEMS.filter((item) => !item.perm || hasPermission(item.perm));
  const visibleNav = user?.roleSlug === 'sales_executive'
    ? baseVisibleNav.filter((item) => ['/', '/sales-workspace', '/customers', '/settings'].includes(item.to))
    : baseVisibleNav;

  const markAllRead = async () => {
    await apiClient.post('/notifications/read-all');
    loadNotifications();
  };

  return (
    <div className="erp-shell">
      <aside className={`erp-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="erp-sidebar-brand justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <div className="erp-brand-icon">
              <CircuitBoard size={22} />
            </div>
            <div>
              <div className="fw-bold text-white" style={{ fontSize: '1.05rem', lineHeight: 1.1 }}>
                triVector
              </div>
              <small style={{ color: '#36c9e8', fontSize: '0.7rem' }}>Industrial Automation · Sales Portal</small>
            </div>
          </div>
          <button
            className="btn btn-sm text-white d-lg-none"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-grow-1 overflow-auto py-2">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `erp-nav-link ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>

        <div className="p-3 border-top border-secondary border-opacity-25">
          <div className="small text-white fw-semibold text-truncate">{user?.fullName}</div>
          <div className="small text-info mb-2" style={{ fontSize: '0.75rem' }}>
            {user?.roleName}
          </div>
          <button onClick={logout} className="btn btn-sm btn-outline-light w-100 d-flex align-items-center justify-content-center gap-2">
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      <div className="erp-main">
        <header className="erp-topbar">
          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-outline-secondary btn-sm d-lg-none"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <span className="fw-semibold" style={{ fontSize: '0.95rem' }}>
                {user?.roleSlug === 'customer' ? 'Customer Portal' : user?.roleSlug === 'sales_executive' ? 'Sales & Customer Relationship Management' : 'Industrial Automation Sales & Operations'}
              </span>
              <span className="badge ms-2" style={{ backgroundColor: 'rgba(40, 119, 239, 0.12)', color: '#2877ef' }}>
                Workspace
              </span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 position-relative">
            <button
              className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
              onClick={toggleTheme}
              title="Toggle Light/Dark Mode"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
              <span className="d-none d-sm-inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>

            <button
              className="btn btn-sm btn-outline-secondary position-relative"
              onClick={() => setShowNotifMenu((prev) => !prev)}
              aria-label="Notifications"
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifMenu && (
              <div
                className="erp-card position-absolute end-0 p-3 shadow-lg"
                style={{ top: '115%', width: '320px', zIndex: 50, maxHeight: '360px', overflowY: 'auto' }}
              >
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <strong className="small">Notifications</strong>
                  <button className="btn btn-link btn-sm p-0 text-decoration-none" onClick={markAllRead}>
                    Mark all read
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <div className="small text-muted">No notifications</div>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <div key={n.id} className={`p-2 mb-1 rounded ${n.is_read ? '' : 'bg-info bg-opacity-10'}`}>
                      <div className="small fw-semibold">{n.title}</div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </header>

        <main className="erp-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
