import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircuitBoard, Lock, Mail, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@trivectorsolutions.com' },
  { label: 'Production Mgr', email: 'production@trivectorsolutions.com' },
  { label: 'Engineering Mgr', email: 'engineering@trivectorsolutions.com' },
  { label: 'QC Mgr', email: 'qc@trivectorsolutions.com' },
  { label: 'Inventory Mgr', email: 'inventory@trivectorsolutions.com' },
  { label: 'Sales Exec', email: 'sales@trivectorsolutions.com' },
  { label: 'Finance Mgr', email: 'finance@trivectorsolutions.com' },
  { label: 'Dispatch Mgr', email: 'dispatch@trivectorsolutions.com' },
  { label: 'Operator', email: 'operator@trivectorsolutions.com' },
  { label: 'Customer Portal', email: 'customer@apexembedded.in' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('superadmin@trivectorsolutions.com');
  const [password, setPassword] = useState('Trivector@2026');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to sign in. Verify API and database connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await apiClient.post('/auth/forgot-password', { email });
      setInfo(
        res.data.devResetToken
          ? `Reset token (dev): ${res.data.devResetToken}`
          : res.data.message
      );
      if (res.data.devResetToken) setResetToken(res.data.devResetToken);
      setMode('reset');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to initiate reset');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await apiClient.post('/auth/reset-password', { email, resetToken, newPassword });
      setInfo(res.data.message);
      setMode('login');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Reset failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center p-3"
      style={{ background: 'linear-gradient(135deg, #07111f 0%, #0b192c 55%, #0d3b46 100%)' }}
    >
      <div className="row g-0 shadow-lg rounded-4 overflow-hidden bg-white" style={{ maxWidth: '960px', width: '100%' }}>
        <div
          className="col-lg-5 p-4 p-lg-5 text-white d-flex flex-column justify-content-between"
          style={{ background: 'linear-gradient(160deg, #0b192c 0%, #102542 70%, #0d9488 140%)' }}
        >
          <div>
            <div className="d-flex align-items-center gap-2 mb-4">
              <div className="erp-brand-icon">
                <CircuitBoard size={24} />
              </div>
              <div>
                <h4 className="mb-0 fw-bold">triVector Solutions</h4>
                <small className="text-info">Industrial Automation &amp; Sales Portal</small>
              </div>
            </div>
            <h5 className="fw-semibold mb-3">Industrial Automation Sales &amp; Delivery</h5>
            <p className="small text-light opacity-75">
              Lead → Customer → Automation Requirement → Quotation → Order → Engineering Support → Commissioning → Service.
            </p>
          </div>
          <div className="mt-4 pt-3 border-top border-secondary border-opacity-25">
            <div className="small fw-semibold text-info mb-2">
              <ShieldCheck size={14} className="me-1" /> Demo Role Quick Fill · Development only
            </div>
            <div className="d-flex flex-wrap gap-1">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('Trivector@2026');
                    setMode('login');
                  }}
                  className="btn btn-sm btn-outline-light py-0 px-2"
                  style={{ fontSize: '0.7rem' }}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-7 p-4 p-lg-5 text-dark">
          <h4 className="fw-bold mb-1">
            {mode === 'login' ? 'Sign In to triVector Solutions' : mode === 'forgot' ? 'Forgot Password' : 'Reset Password'}
          </h4>
          <p className="text-muted small mb-4">
            {mode === 'login'
              ? 'Access your secure sales and operations workspace'
              : 'Recover access to your ERP account'}
          </p>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          {info && <div className="alert alert-success py-2 small">{info}</div>}

          {mode === 'login' && (
            <form onSubmit={handleLogin}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Work Email</label>
                <div className="input-group">
                  <span className="input-group-text"><Mail size={16} /></span>
                  <input
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Password</label>
                <div className="input-group">
                  <span className="input-group-text"><Lock size={16} /></span>
                  <input
                    type="password"
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setMode('forgot')}>
                  Forgot password?
                </button>
              </div>
              <button type="submit" disabled={submitting} className="btn btn-pcb-primary w-100 py-2">
                {submitting ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Registered Email</label>
                <input
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="d-flex gap-2">
                <button type="submit" disabled={submitting} className="btn btn-pcb-primary">
                  Request Reset Token
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMode('login')}>
                  Back to Login
                </button>
              </div>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Reset Token</label>
                <div className="input-group">
                  <span className="input-group-text"><KeyRound size={16} /></span>
                  <input
                    type="text"
                    className="form-control"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label small fw-semibold">New Password (min 8 chars)</label>
                <input
                  type="password"
                  className="form-control"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>
              <div className="d-flex gap-2">
                <button type="submit" disabled={submitting} className="btn btn-pcb-primary">
                  Update Password
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMode('login')}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
