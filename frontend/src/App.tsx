import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { EnquiriesPage } from './pages/EnquiriesPage';
import { CustomersPage } from './pages/CustomersPage';
import { QuotationsPage } from './pages/QuotationsPage';
import { OrdersPage } from './pages/OrdersPage';
import { EngineeringPage } from './pages/EngineeringPage';
import { ProductionPlanningPage } from './pages/ProductionPlanningPage';
import { PcbFabricationPage } from './pages/PcbFabricationPage';
import { PcbAssemblyPage } from './pages/PcbAssemblyPage';
import { InventoryPage } from './pages/InventoryPage';
import { QualityControlPage } from './pages/QualityControlPage';
import { TestingPage } from './pages/TestingPage';
import { DispatchPage } from './pages/DispatchPage';
import { FinancePage } from './pages/FinancePage';
import { ReportsPage } from './pages/ReportsPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { SettingsPage } from './pages/SettingsPage';
import { SalesWorkspacePage } from './pages/SalesWorkspacePage';


function NonSalesRoleRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user?.roleSlug === 'sales_executive') return <Navigate to="/sales-workspace" replace />;
  return <>{children}</>;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-5 text-center">Authenticating session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function AppRoutes() {
  const { user } = useAuth();
  const openSalesWorkspace = user?.roleSlug === 'sales_executive' || user?.roleSlug === 'super_admin' || user?.roleSlug === 'company_admin';
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={openSalesWorkspace ? <Navigate to="/sales-workspace" replace /> : <DashboardPage />} />
        <Route path="sales-workspace" element={<SalesWorkspacePage />} />
        <Route path="enquiries" element={<NonSalesRoleRoute><EnquiriesPage /></NonSalesRoleRoute>} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="quotations" element={<NonSalesRoleRoute><QuotationsPage /></NonSalesRoleRoute>} />
        <Route path="orders" element={<NonSalesRoleRoute><OrdersPage /></NonSalesRoleRoute>} />
        <Route path="engineering" element={<NonSalesRoleRoute><EngineeringPage /></NonSalesRoleRoute>} />
        <Route path="production-planning" element={<NonSalesRoleRoute><ProductionPlanningPage /></NonSalesRoleRoute>} />
        <Route path="pcb-fabrication" element={<NonSalesRoleRoute><PcbFabricationPage /></NonSalesRoleRoute>} />
        <Route path="pcb-assembly" element={<NonSalesRoleRoute><PcbAssemblyPage /></NonSalesRoleRoute>} />
        <Route path="inventory" element={<NonSalesRoleRoute><InventoryPage /></NonSalesRoleRoute>} />
        <Route path="quality-control" element={<NonSalesRoleRoute><QualityControlPage /></NonSalesRoleRoute>} />
        <Route path="testing" element={<NonSalesRoleRoute><TestingPage /></NonSalesRoleRoute>} />
        <Route path="dispatch" element={<NonSalesRoleRoute><DispatchPage /></NonSalesRoleRoute>} />
        <Route path="finance" element={<NonSalesRoleRoute><FinancePage /></NonSalesRoleRoute>} />
        <Route path="reports" element={<NonSalesRoleRoute><ReportsPage /></NonSalesRoleRoute>} />
        <Route path="ai-assistant" element={<NonSalesRoleRoute><AiAssistantPage /></NonSalesRoleRoute>} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter basename="/sales">
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
