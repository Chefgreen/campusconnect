import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/store.jsx';
import { TYPE_ICONS, TYPE_LABELS, timeAgo } from '../lib/format.js';
import { Avatar, VerifiedBadge } from './ui.jsx';
import CookieConsent from './CookieConsent.jsx';
import { analytics } from '../lib/telemetry.js';
import ccLogo from '../assets/cc-logo.svg';

const MODULES = ['marketplace', 'accommodation', 'tutor', 'job', 'roommate', 'lostfound'];

function useOutsideClose(ref, onClose) {
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onClose]);
}

function NotificationsMenu() {
  const { counts, refreshCounts } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const ref = useRef(null);
  useOutsideClose(ref, () => setOpen(false));

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      try { setItems((await api.get('/notifications?limit=12')).notifications); } catch { /* ignore */ }
    }
  }

  async function markAll() {
    await api.post('/notifications/read-all');
    setItems((list) => list.map((n) => ({ ...n, is_read: 1 })));
    refreshCounts();
  }

  async function openItem(n) {
    setOpen(false);
    if (!n.is_read) { await api.patch(`/notifications/${n.id}/read`); refreshCounts(); }
  }

  return (
    <div className="menu-wrap" ref={ref}>
      <button className="icon-btn" onClick={toggle} aria-label="Notifications" title="Notifications">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {counts.notifications > 0 && <span className="badge-dot">{counts.notifications > 9 ? '9+' : counts.notifications}</span>}
      </button>
      {open && (
        <div className="dropdown wide">
          <div className="head spread">
            <strong className="small">Notifications</strong>
            <button className="btn ghost sm" onClick={markAll}>Mark all read</button>
          </div>
          {items.length === 0 && <div className="small muted" style={{ padding: '1rem .6rem' }}>Nothing yet.</div>}
          {items.map((n) => (
            <Link
              key={n.id}
              to={n.link || '/dashboard/notifications'}
              onClick={() => openItem(n)}
              style={{ background: n.is_read ? undefined : '#f2f9f8' }}
            >
              <div className="small strong">{n.title}</div>
              {n.body && <div className="small muted" style={{ lineHeight: 1.35 }}>{n.body.slice(0, 90)}</div>}
              <div className="small muted">{timeAgo(n.created_at)}</div>
            </Link>
          ))}
          <div className="sep" />
          <Link to="/dashboard/notifications" onClick={() => setOpen(false)}>View all notifications</Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  useOutsideClose(ref, () => setOpen(false));

  return (
    <div className="menu-wrap" ref={ref}>
      <button className="avatar-btn" onClick={() => setOpen(!open)} aria-label="Account menu" title={user.full_name}>
        <Avatar user={user} />
      </button>
      {open && (
        <div className="dropdown" onClick={() => setOpen(false)}>
          <div className="head">
            <div className="small strong">{user.full_name}</div>
            <div className="small muted">{user.email}</div>
            <div style={{ marginTop: '.35rem' }}><VerifiedBadge status={user.verification_status} /></div>
          </div>
          <Link to="/dashboard">My dashboard</Link>
          <Link to="/dashboard/listings">My listings</Link>
          <Link to="/dashboard/favorites">Favourites</Link>
          <Link to="/dashboard/saved-searches">Saved searches</Link>
          <Link to="/dashboard/messages">Messages</Link>
          <Link to="/dashboard/applications">Applications</Link>
          <Link to={`/profile/${user.id}`}>Public profile</Link>
          <Link to="/settings">Settings</Link>
          {isAdmin && <><div className="sep" /><Link to="/admin">Administrator console</Link></>}
          <div className="sep" />
          <button onClick={() => { logout(); navigate('/'); }}>Sign out</button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, counts } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const [term, setTerm] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const isLanding = location.pathname === '/';

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  useEffect(() => {
    setNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Dynamic SEO Titles & Meta Descriptions
    const path = location.pathname;
    let pageTitle = 'Campus Connect - University Student Marketplace & Services';
    let metaDesc = 'One verified student account for the campus marketplace, student accommodation, peer tutors, part-time jobs, roommates and lost-and-found.';

    if (path === '/') {
      pageTitle = 'Campus Connect - University Student Marketplace & Services';
    } else if (path.startsWith('/browse/')) {
      const type = path.split('/')[2];
      const titles = {
        marketplace: 'Campus Marketplace · Buy & Sell Student Items',
        accommodation: 'Student Accommodation & Boarding Houses',
        tutor: 'Peer Tutors & Academic Assistance',
        job: 'Student Jobs, Internships & Campus Work',
        roommate: 'Find a University Roommate',
        lostfound: 'Campus Lost & Found Registry',
      };
      if (titles[type]) {
        pageTitle = `${titles[type]} | Campus Connect`;
        metaDesc = `Discover verified student ${titles[type].toLowerCase()} at University of Lusaka on Campus Connect.`;
      }
    } else if (path === '/search') {
      pageTitle = 'Search Campus Listings | Campus Connect';
    } else if (path === '/privacy') {
      pageTitle = 'Privacy Policy | Campus Connect';
      metaDesc = 'Learn how Campus Connect safeguards university student data, identity verification, and platform communications.';
    } else if (path === '/terms') {
      pageTitle = 'Terms & Conditions | Campus Connect';
      metaDesc = 'Official user agreement, student marketplace conduct, safety rules, and transaction policies.';
    } else if (path === '/login') {
      pageTitle = 'Sign In | Campus Connect';
    } else if (path === '/register') {
      pageTitle = 'Create a Verified Student Account | Campus Connect';
    } else if (path === '/post') {
      pageTitle = 'Publish a Listing | Campus Connect';
    } else if (path.startsWith('/dashboard')) {
      const sub = path.split('/')[2] || 'overview';
      pageTitle = `${sub.charAt(0).toUpperCase() + sub.slice(1)} · Student Dashboard | Campus Connect`;
    } else if (path.startsWith('/admin')) {
      pageTitle = 'Administrator Console | Campus Connect';
    } else if (path === '/settings') {
      pageTitle = 'Account Settings | Campus Connect';
    }

    document.title = pageTitle;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', metaDesc);

    analytics.pageView(path);
  }, [location.pathname]);

  function submitSearch(e) {
    e.preventDefault();
    if (term.trim()) navigate(`/search?q=${encodeURIComponent(term.trim())}`);
  }

  return (
    <>
      <header className={`site-header ${isLanding ? (scrolled ? 'solid-nav scrolled' : 'transparent-nav') : 'solid-nav'}`}>
        <div className="container bar">
          <Link to="/" className="brand" aria-label="Campus Connect">
            <img src={ccLogo} alt="Campus Connect" className="brand-logo" />
            <span className="brand-name">Campus Connect</span>
          </Link>

          <nav className={`nav-links tabs ${navOpen ? 'open' : ''}`} aria-label="Main Navigation">
            {MODULES.map((m) => {
              const isChecked = location.pathname === `/browse/${m}` || location.pathname.startsWith(`/browse/${m}/`);
              return (
                <div className="tab-group" key={m}>
                  <input
                    type="radio"
                    name="nav-tabs"
                    id={`nav-tab-${m}`}
                    checked={isChecked}
                    onChange={() => {
                      navigate(`/browse/${m}`);
                      setNavOpen(false);
                    }}
                  />
                  <label
                    htmlFor={`nav-tab-${m}`}
                    title={TYPE_LABELS[m]}
                    aria-label={TYPE_LABELS[m]}
                    onClick={() => {
                      navigate(`/browse/${m}`);
                      setNavOpen(false);
                    }}
                  >
                    <span className={`tab-icon nav-icon-${m}`} aria-hidden="true" />
                    <span className="tab-tooltip">{TYPE_LABELS[m]}</span>
                  </label>
                  <span className="tab-caption">{TYPE_LABELS[m]}</span>
                </div>
              );
            })}
          </nav>

          <form onSubmit={submitSearch} className="header-search">
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search everything…"
              aria-label="Search all listings"
            />
          </form>

          <div className="header-actions">
            {user ? (
              <>
                <Link to="/post" className="btn primary sm post-btn">+ Post</Link>
                <Link to="/dashboard/messages" className="icon-btn" title="Messages" aria-label="Messages">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  {counts.messages > 0 && <span className="badge-dot">{counts.messages > 9 ? '9+' : counts.messages}</span>}
                </Link>
                <NotificationsMenu />
                <AccountMenu />
              </>
            ) : (
              <>
                <Link to="/login" className="btn sm nav-login-btn">Sign in</Link>
                <Link to="/register" className="btn primary sm nav-signup-btn">Sign Up</Link>
              </>
            )}

            <button
              className="icon-btn mobile-toggle"
              onClick={() => setNavOpen(!navOpen)}
              aria-label="Toggle navigation"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main key={location.pathname} className="main-blur-transition"><Outlet /></main>

      <footer className="site-footer">
        <div className="container">
          <div className="spread" style={{ alignItems: 'flex-start' }}>
            <div className="footer-brand-wrap">
              <img src={ccLogo} alt="Campus Connect" className="footer-logo" />
              <div>
                <strong style={{ color: 'var(--color-primary)', fontSize: '1.05rem' }}>Campus Connect</strong>
                <div>Zambia's Centralized University Marketplace and Student Services Network</div>
                <div className="small muted">University of Lusaka · UNZA · CBU & Zambian Higher Education Institutions</div>
              </div>
            </div>
            <div className="stack-sm" style={{ textAlign: 'right' }}>
              <div className="row-wrap small" style={{ justifyContent: 'flex-end', gap: '0.85rem' }}>
                {MODULES.map((m) => <Link key={m} to={`/browse/${m}`} style={{ fontWeight: 600 }}>{TYPE_LABELS[m]}</Link>)}
              </div>
              <div className="row-wrap small muted" style={{ justifyContent: 'flex-end', gap: '1rem', marginTop: '0.4rem' }}>
                <Link to="/privacy">Privacy Policy</Link>
                <span>·</span>
                <Link to="/terms">Terms & Conditions</Link>
                <span>·</span>
                <Link to="/search">Search Directory</Link>
              </div>
            </div>
          </div>
          <div className="small mt spread" style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div className="muted">
              🛡️ Verified student peer-to-peer exchanges. Meet in public campus areas (libraries, student centers) to verify goods.
            </div>
            <div className="muted">
              © {new Date().getFullYear()} Campus Connect. All rights reserved.
            </div>
          </div>
        </div>
      </footer>

      <CookieConsent />
    </>
  );
}
