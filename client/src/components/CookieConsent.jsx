import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'cc_cookie_consent_choice';

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        // Small delay so page renders first
        const t = setTimeout(() => setVisible(true), 800);
        return () => clearTimeout(t);
      }
    } catch {
      // ignore
    }
  }, []);

  function handleChoice(val) {
    try {
      localStorage.setItem(STORAGE_KEY, val);
    } catch {
      // ignore
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <aside
      className="cookie-banner"
      role="region"
      aria-label="Cookie and Privacy Consent"
      style={{
        position: 'fixed',
        bottom: '1.25rem',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(920px, calc(100vw - 2rem))',
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(148, 163, 184, 0.3)',
        borderRadius: '12px',
        boxShadow: '0 12px 36px -4px rgba(15, 23, 42, 0.16), 0 4px 12px -2px rgba(15, 23, 42, 0.08)',
        padding: '1.1rem 1.4rem',
        zIndex: 9999,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        animation: 'slideUpFade 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <div style={{ flex: '1 1 480px', minWidth: '280px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
          <span style={{ fontSize: '1.2rem' }}>🍪</span>
          <strong style={{ fontSize: '0.95rem', color: 'var(--ink)' }}>Cookie & Privacy Notice</strong>
        </div>
        <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569', lineHeight: 1.45 }}>
          We use essential browser cookies and local storage to keep you signed in, protect campus accounts, and remember your search preferences.
          Read our <Link to="/privacy" style={{ color: 'var(--primary)', fontWeight: 500, textDecoration: 'underline' }}>Privacy Policy</Link> to learn more.
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => handleChoice('essential')}
          style={{ fontSize: '0.85rem' }}
        >
          Essential only
        </button>
        <button
          type="button"
          className="btn primary sm"
          onClick={() => handleChoice('all')}
          style={{ fontSize: '0.85rem', fontWeight: 600 }}
        >
          Accept all
        </button>
      </div>
    </aside>
  );
}
