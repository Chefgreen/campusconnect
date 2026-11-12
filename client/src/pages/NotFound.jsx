import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TYPE_LABELS } from '../lib/format.js';

export default function NotFound() {
  const [term, setTerm] = useState('');
  const navigate = useNavigate();

  function onSearch(e) {
    e.preventDefault();
    if (term.trim()) {
      navigate(`/search?q=${encodeURIComponent(term.trim())}`);
    }
  }

  const quickLinks = ['marketplace', 'accommodation', 'job', 'tutor', 'lostfound'];

  return (
    <div className="container page" style={{ maxWidth: 780, margin: '2rem auto 4rem', textAlign: 'center' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 90, height: 90, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary)', fontSize: '2.5rem', marginBottom: '1.25rem' }}>
        🧭
      </div>

      <div className="badge small mb" style={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
        Error 404 · Page Not Found
      </div>

      <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.75rem)', margin: '0.2rem 0 0.8rem', color: 'var(--ink)', fontWeight: 800 }}>
        Lost on campus?
      </h1>

      <p className="muted" style={{ fontSize: '1.05rem', maxWidth: 520, margin: '0 auto 1.8rem', lineHeight: 1.55 }}>
        The page you are looking for might have been moved, expired, or doesn’t exist anymore. Let’s help you get back on track.
      </p>

      {/* Quick Search */}
      <form onSubmit={onSearch} style={{ maxWidth: 460, margin: '0 auto 2.2rem', display: 'flex', gap: '0.5rem' }}>
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search for books, laptops, accommodation…"
          style={{ flex: 1, padding: '0.75rem 1rem', fontSize: '0.95rem', borderRadius: '8px', border: '1px solid var(--line)' }}
        />
        <button type="submit" className="btn primary" style={{ padding: '0.75rem 1.25rem' }}>
          Search
        </button>
      </form>

      {/* Quick Navigation Cards */}
      <div style={{ background: '#f8fafc', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--line)', marginBottom: '2rem', textAlign: 'left' }}>
        <div className="small strong muted" style={{ textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.8rem' }}>
          Popular Campus Categories
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          {quickLinks.map((key) => (
            <Link
              key={key}
              to={`/browse/${key}`}
              className="btn sm"
              style={{ background: '#ffffff', border: '1px solid var(--line)', borderRadius: '20px', padding: '0.4rem 0.9rem', fontSize: '0.88rem' }}
            >
              {TYPE_LABELS[key] || key}
            </Link>
          ))}
        </div>
      </div>

      <div>
        <Link to="/" className="btn primary" style={{ padding: '0.7rem 1.6rem', fontSize: '0.95rem' }}>
          ← Return to Campus Home
        </Link>
      </div>
    </div>
  );
}
