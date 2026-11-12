import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../lib/store.jsx';
import { Alert } from '../components/ui.jsx';
import ccLogo from '../assets/cc-logo.svg';

const DEMO = [
  ['Student (verified)', 'dalitso.mwansa@student.unilus.ac.zm'],
  ['Student (pending verification)', 'natasha.banda@gmail.com'],
  ['Employer', 'careers@zamtel-demo.co.zm'],
  ['Administrator', 'admin@unilus.ac.zm'],
];

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${user.full_name.split(' ')[0]}.`);
      navigate(location.state?.from ?? (user.role === 'admin' ? '/admin' : '/dashboard'), { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-split-page">
      {/* ── Left Half: Zambian Campus Life Image with Deep Green Gradient Overlay ── */}
      {/* To swap image, replace '/campus-bg.jpg' in client/public/campus-bg.jpg or edit .auth-split-banner background */}
      <div className="auth-split-banner">
        <div className="auth-banner-header">
          <img src={ccLogo} alt="Campus Connect Logo" className="auth-banner-logo" />
          <span className="auth-banner-brand">Campus Connect</span>
        </div>

        <div className="auth-banner-content">
          <div className="auth-badge-pill">
            <span>🇿🇲</span>
            <span>Zambian Universities Network</span>
          </div>
          <h1 className="auth-banner-headline">
            Everything campus life needs, in one place.
          </h1>
          <p className="auth-banner-sub">
            The centralized student marketplace, accommodation finder, peer tutoring, and campus jobs network built for Zambian higher education.
          </p>

          <div className="auth-trust-list">
            <div className="auth-trust-item">
              <span className="auth-trust-icon">✓</span>
              <span>Verified Student Accounts (UNILUS, UNZA, CBU & more)</span>
            </div>
            <div className="auth-trust-item">
              <span className="auth-trust-icon">✓</span>
              <span>Safe on-campus exchanges & trusted student ratings</span>
            </div>
            <div className="auth-trust-item">
              <span className="auth-trust-icon">✓</span>
              <span>Zero commissions for student buyers and sellers</span>
            </div>
          </div>
        </div>

        <div className="auth-banner-footer">
          <span>University of Lusaka · Student Services & Marketplace System</span>
        </div>
      </div>

      {/* ── Right Half: Clean White Login Panel Centered Vertically ── */}
      <div className="auth-split-form-wrap">
        <div className="auth-split-card">
          <div className="auth-card-head">
            <h2 className="auth-card-title">Welcome back</h2>
            <p className="auth-card-desc">
              Sign in with your university student email or account ID to continue.
            </p>
          </div>

          <Alert tone="error">{error}</Alert>

          <form className="auth-form-body" onSubmit={submit}>
            <div className="field">
              <label htmlFor="email">Email or Student ID</label>
              <input
                id="email"
                type="text"
                required
                placeholder="e.g. student@student.unilus.ac.zm"
                autoComplete="username email"
                autoFocus
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="password-field-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="auth-actions-row">
              <label className="auth-remember-check">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="auth-forgot-link"
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                onClick={() => toast.info('For institutional account resets, contact your university registrar or campus IT administrator.')}
              >
                Forgot password?
              </button>
            </div>

            <button type="submit" className="btn primary block" disabled={busy} style={{ padding: '0.8rem', fontSize: '1rem' }}>
              {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="auth-switch-prompt">
            Don't have an account? <Link to="/register">Sign up</Link>
          </p>

          {/* Quick Demo accounts selector */}
          <div className="auth-demo-box">
            <div className="auth-demo-title">Quick Demo Login</div>
            <p className="auth-demo-desc">
              Select an account to autofill (password: <code>password123</code>):
            </p>
            <div className="auth-demo-pills">
              {DEMO.map(([label, email]) => (
                <button
                  key={email}
                  type="button"
                  className="auth-demo-pill"
                  onClick={() => setForm({ email, password: 'password123' })}
                >
                  <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>{label}</span>
                  <span style={{ color: 'var(--color-primary)', fontSize: '0.78rem' }}>Autofill →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
