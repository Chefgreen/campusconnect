import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useMeta, useToast } from '../lib/store.jsx';
import { Alert } from '../components/ui.jsx';
import ccLogo from '../assets/cc-logo.svg';
import { UNILUS_PROGRAMMES, getPasswordCriteria, getPasswordError, isPasswordValid } from '../lib/constants.js';

export default function Register() {
  const { register } = useAuth();
  const meta = useMeta();
  const toast = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [customProgram, setCustomProgram] = useState('');
  const [form, setForm] = useState({
    role: 'student',
    full_name: '',
    email: '',
    password: '',
    confirm: '',
    student_id: '',
    university: 'University of Lusaka',
    program: '',
    year_of_study: '',
    phone: '',
  });

  const [touched, setTouched] = useState({});
  const markTouched = (k) => () => setTouched((prev) => ({ ...prev, [k]: true }));

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const willAutoVerify = form.role === 'student' && /@(student\.)?unilus\.ac\.zm$/i.test(form.email.trim());

  const emailValid = !form.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const passwordCriteria = getPasswordCriteria(form.password);
  const passwordValid = isPasswordValid(form.password);
  const passwordsMatch = Boolean(form.password && form.confirm && form.password === form.confirm);
  const passwordsMismatch = Boolean(form.password && form.confirm && form.password !== form.confirm);
  const phoneInvalid = Boolean(form.phone && !/^[0-9+\s\-()]{8,20}$/.test(form.phone.trim()));

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!form.full_name.trim() || form.full_name.trim().length < 2) {
      return setError('Please enter your full name (minimum 2 characters).');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return setError('Please enter a valid e-mail address.');
    }
    const pwError = getPasswordError(form.password);
    if (pwError) {
      return setError(pwError);
    }
    if (form.password !== form.confirm) {
      return setError('The two passwords do not match.');
    }
    if (form.role === 'student' && (!form.student_id.trim() || form.student_id.trim().length < 3)) {
      return setError('Please enter a valid student ID number.');
    }
    if (phoneInvalid) {
      return setError('Please enter a valid phone number (at least 8 digits) or leave blank.');
    }

    setBusy(true);
    try {
      const resolvedProgram = form.program === 'Other' ? customProgram.trim() : form.program.trim();
      if (form.role === 'student' && form.program === 'Other' && !resolvedProgram) {
        setBusy(false);
        return setError('Please specify your programme name.');
      }
      const { confirm, ...payload } = { ...form, program: resolvedProgram };
      if (payload.role !== 'student') { delete payload.student_id; delete payload.program; delete payload.year_of_study; }
      const user = await register(payload);
      toast.success(
        user.verification_status === 'verified'
          ? 'Account created and verified. You can start posting right away.'
          : 'Account created. Submit your student details for verification.',
      );
      navigate(user.verification_status === 'verified' ? '/dashboard' : '/settings');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-split-page">
      {/* ── Left Half: Campus Life Banner with Deep Green Overlay ── */}
      <div className="auth-split-banner">
        <div className="auth-banner-header">
          <img src={ccLogo} alt="Campus Connect Logo" className="auth-banner-logo" />
          <span className="auth-banner-brand">Campus Connect</span>
        </div>

        <div className="auth-banner-content">
          <div className="auth-badge-pill">
            <span>🎓</span>
            <span>Student Verification Portal</span>
          </div>
          <h1 className="auth-banner-headline">
            Join your verified campus student network.
          </h1>
          <p className="auth-banner-sub">
            One single account unlocks the student marketplace, boarding houses, peer tutors, part-time campus gigs, and roommates.
          </p>

          <div className="auth-trust-list">
            <div className="auth-trust-item">
              <span className="auth-trust-icon">✓</span>
              <span>Instant auto-verification with university @unilus.ac.zm email</span>
            </div>
            <div className="auth-trust-item">
              <span className="auth-trust-icon">✓</span>
              <span>Verified student badge prevents scammers from operating</span>
            </div>
            <div className="auth-trust-item">
              <span className="auth-trust-icon">✓</span>
              <span>100% free to register, post listings, and connect</span>
            </div>
          </div>
        </div>

        <div className="auth-banner-footer">
          <span>Official University of Lusaka Final Year Capstone Platform · 🇿🇲 Zambia</span>
        </div>
      </div>

      {/* ── Right Half: Clean Registration Form Panel ── */}
      <div className="auth-split-form-wrap">
        <div className="auth-split-card wide">
          <div className="auth-card-head">
            <h2 className="auth-card-title">Create Account</h2>
            <p className="auth-card-desc">
              Enter your details to create your verified student account.
            </p>
          </div>

          <Alert tone="error">{error}</Alert>

          <form className="auth-form-body" onSubmit={submit}>
            {/* Role selector */}
            <div className="field">
              <label>I am registering as</label>
              <div className="row" style={{ gap: '.6rem' }}>
                {[['student', '🎓 University Student'], ['employer', '🏢 Employer / Landlord']].map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    className={`btn sm grow ${form.role === v ? 'primary' : ''}`}
                    onClick={() => setForm({ ...form, role: v })}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="full_name">Full Name *</label>
              <input
                id="full_name"
                required
                placeholder="e.g. Dalitso Mwansa"
                value={form.full_name}
                onChange={set('full_name')}
              />
            </div>

            <div className="field">
              <label htmlFor="email">E-mail Address *</label>
              <input
                id="email"
                type="email"
                required
                placeholder="student@student.unilus.ac.zm"
                value={form.email}
                onChange={set('email')}
                onBlur={markTouched('email')}
              />
              {touched.email && !emailValid && (
                <div style={{ color: 'var(--color-danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                  ⚠️ Please enter a valid email address
                </div>
              )}
              {form.role === 'student' && (
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem', color: willAutoVerify ? 'var(--ok)' : 'var(--color-text-subtle)' }}>
                  {willAutoVerify
                    ? '✓ University e-mail detected — verified automatically upon sign-up.'
                    : 'A university e-mail verifies you instantly; personal emails require admin review.'}
                </div>
              )}
            </div>

            {form.role === 'student' && (
              <>
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="student_id">Student ID *</label>
                    <input
                      id="student_id"
                      required
                      placeholder="e.g. 21012345"
                      value={form.student_id}
                      onChange={set('student_id')}
                      onBlur={markTouched('student_id')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="university">University *</label>
                    <select
                      id="university"
                      required
                      value={form.university}
                      onChange={set('university')}
                    >
                      <option value="University of Lusaka">University of Lusaka</option>
                      <option value="University of Zambia">University of Zambia (UNZA)</option>
                      <option value="Copperbelt University">Copperbelt University (CBU)</option>
                    </select>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="program">Programme of Study</label>
                    <select
                      id="program"
                      value={form.program}
                      onChange={set('program')}
                    >
                      <option value="">Select programme</option>
                      {(meta?.programmes ?? UNILUS_PROGRAMMES).map((group) => (
                        <optgroup key={group.faculty} label={group.faculty}>
                          {group.programmes.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </optgroup>
                      ))}
                      <option value="Other">Other (Not listed)</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="year">Year of Study</label>
                    <select
                      id="year"
                      value={form.year_of_study}
                      onChange={set('year_of_study')}
                    >
                      <option value="">Select year</option>
                      {['1', '2', '3', '4', '5', 'Postgraduate'].map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                </div>

                {form.program === 'Other' && (
                  <div className="field">
                    <label htmlFor="custom_program">Specify Programme Name *</label>
                    <input
                      id="custom_program"
                      placeholder="e.g. BSc Software Engineering"
                      value={customProgram}
                      onChange={(e) => setCustomProgram(e.target.value)}
                    />
                  </div>
                )}
              </>
            )}

            <div className="field">
              <label htmlFor="phone">Phone Number (Optional)</label>
              <input
                id="phone"
                placeholder="e.g. +260 97 1234567"
                value={form.phone}
                onChange={set('phone')}
                onBlur={markTouched('phone')}
              />
              {touched.phone && phoneInvalid && (
                <div style={{ color: 'var(--color-danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                  ⚠️ Phone number must contain at least 8 digits
                </div>
              )}
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="password">Password *</label>
                <div className="password-field-wrap">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Min. 6 chars"
                    value={form.password}
                    onChange={set('password')}
                    onBlur={markTouched('password')}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="confirm">Confirm Password *</label>
                <input
                  id="confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Repeat password"
                  value={form.confirm}
                  onChange={set('confirm')}
                  onBlur={markTouched('confirm')}
                />
              </div>
            </div>

            {form.password && (
              <div
                style={{
                  padding: '0.65rem 0.85rem',
                  background: 'var(--color-surface-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  fontSize: '0.78rem',
                  marginBottom: '1rem',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.35rem 0.75rem',
                }}
              >
                <span style={{ color: passwordCriteria.length ? 'var(--ok)' : 'var(--color-text-subtle)', fontWeight: passwordCriteria.length ? 600 : 400 }}>
                  {passwordCriteria.length ? '✓' : '○'} Min. 6 characters
                </span>
                <span style={{ color: passwordCriteria.upper ? 'var(--ok)' : 'var(--color-text-subtle)', fontWeight: passwordCriteria.upper ? 600 : 400 }}>
                  {passwordCriteria.upper ? '✓' : '○'} Uppercase (A-Z)
                </span>
                <span style={{ color: passwordCriteria.lower ? 'var(--ok)' : 'var(--color-text-subtle)', fontWeight: passwordCriteria.lower ? 600 : 400 }}>
                  {passwordCriteria.lower ? '✓' : '○'} Lowercase (a-z)
                </span>
                <span style={{ color: passwordCriteria.special ? 'var(--ok)' : 'var(--color-text-subtle)', fontWeight: passwordCriteria.special ? 600 : 400 }}>
                  {passwordCriteria.special ? '✓' : '○'} Special character
                </span>
              </div>
            )}

            {form.confirm && (
              <div style={{ marginBottom: '1rem', fontSize: '0.82rem' }}>
                {passwordsMatch && (
                  <div style={{ color: 'var(--ok)', fontWeight: 600 }}>✓ Passwords match</div>
                )}
                {passwordsMismatch && (
                  <div style={{ color: 'var(--color-danger)', fontWeight: 600 }}>✕ Passwords do not match</div>
                )}
              </div>
            )}

            <button type="submit" className="btn primary block" disabled={busy} style={{ padding: '0.8rem', fontSize: '1rem' }}>
              {busy ? 'Creating account…' : 'Create Account'}
            </button>

            <p className="small muted" style={{ textAlign: 'center', margin: '0.85rem 0 0', lineHeight: 1.5 }}>
              By creating an account, you agree to our <Link to="/terms">Terms & Conditions</Link> and <Link to="/privacy">Privacy Policy</Link>.
            </p>
          </form>

          <p className="auth-switch-prompt">
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
