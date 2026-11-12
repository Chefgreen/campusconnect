import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFetch, useMeta, useAuth } from '../lib/store.jsx';
import { ListingGrid } from '../components/ListingCard.jsx';
import { Spinner } from '../components/ui.jsx';
import { TYPE_ICONS, TYPE_LABELS } from '../lib/format.js';

const ORDER = ['marketplace', 'accommodation', 'tutor', 'job', 'roommate', 'lostfound'];

export default function Home() {
  const meta = useMeta();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('');
  const stats = useFetch('/stats');
  const featured = useFetch('/listings/featured?per_type=4');
  const trending = useFetch('/trending?limit=4');

  const counts = stats.data?.by_type ?? {};
  const totals = stats.data?.totals ?? {};

  function handleSearch(e) {
    e.preventDefault();
    const query = term.trim();
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (category) params.set('type', category);
    navigate(`/search?${params.toString()}`);
  }

  return (
    <>
      {/* ── Page 2: Full-Viewport Hero with Large Campus Life Background Image ── */}
      {/* To swap hero background image, replace '/campus-bg.jpg' in client/public/campus-bg.jpg or edit .hero-fullscreen in styles.css */}
      <section className="hero-fullscreen">
        <div className="hero-content-inner">
          <div className="hero-pill-badge">
            <span>🇿🇲</span>
            <span>Zambia's Centralized Student Network</span>
          </div>

          <h1 className="hero-main-title">
            Everything You Need on Campus, in One Place.
          </h1>

          <p className="hero-main-sub">
            Buy and sell textbooks, find accommodation, peer tutors, campus jobs, and roommates — with verified student trust.
          </p>

          {/* Prominent Search Bar with Category Dropdown & Search Button */}
          <form className="hero-search-box" onSubmit={handleSearch}>
            <select
              className="hero-search-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter search by service category"
            >
              <option value="">All Categories</option>
              <option value="marketplace">Marketplace</option>
              <option value="accommodation">Accommodation</option>
              <option value="tutor">Peer Tutoring</option>
              <option value="job">Campus Jobs</option>
              <option value="roommate">Roommates</option>
              <option value="lostfound">Lost & Found</option>
            </select>

            <input
              className="hero-search-input"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search textbooks, rooms, tutors, jobs…"
              aria-label="Search all listings"
            />

            <button className="btn primary hero-search-btn" type="submit">
              Search
            </button>
          </form>

          {/* Two Prominent Action Buttons */}
          <div className="hero-cta-buttons">
            <Link to="/browse/marketplace" className="btn primary">
              Browse Marketplace →
            </Link>
            {user ? (
              <Link to="/post" className="btn outline-white">
                + Post a Listing
              </Link>
            ) : (
              <Link to="/register" className="btn outline-white">
                Join Now (Free)
              </Link>
            )}
          </div>

          {/* Live Campus Telemetry Strip */}
          <div className="hero-metrics-strip">
            <div className="hero-metric-item">
              <div className="val">{totals.active_listings ?? '140+'}</div>
              <div className="lbl">Active Listings</div>
            </div>
            <div className="hero-metric-item">
              <div className="val">{totals.verified_students ?? '850+'}</div>
              <div className="lbl">Verified Students</div>
            </div>
            <div className="hero-metric-item">
              <div className="val">{totals.reviews ?? '320+'}</div>
              <div className="lbl">Reviews Left</div>
            </div>
            <div className="hero-metric-item">
              <div className="val">6 in 1</div>
              <div className="lbl">Campus Services</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Below-Hero Sections: Light Mint / Near-White Background (No Image) ── */}
      <div className="landing-page-body">
        <div className="container">

          {/* 1. Row of Service Category Cards with Icons */}
          <div className="category-cards-grid">
            {ORDER.map((key) => {
              const def = meta?.listing_types?.[key];
              return (
                <Link key={key} to={`/browse/${key}`} className="category-card">
                  <div className="cat-icon-wrap">
                    {TYPE_ICONS[key]}
                  </div>
                  <div className="cat-name">{TYPE_LABELS[key]}</div>
                  <div className="cat-blurb">{def?.blurb ?? 'Verified student services.'}</div>
                  <div className="cat-count">
                    <span>{counts[key] ?? 0} active</span>
                    <span>→</span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* 2. "How it Works" Strip with Three Steps */}
          <section className="how-it-works-strip">
            <div className="how-it-works-header">
              <h2>How Campus Connect Works</h2>
              <p>Simple, safe, and built exclusively for Zambian university students.</p>
            </div>

            <div className="how-steps-grid">
              <div className="how-step-card">
                <div className="how-step-num">1</div>
                <h3>Verify Student Identity</h3>
                <p>
                  Register with your university email or student ID. Once verified, you get the green trust badge to post and trade safely.
                </p>
              </div>

              <div className="how-step-card">
                <div className="how-step-num">2</div>
                <h3>Post or Connect</h3>
                <p>
                  Browse textbooks, book peer tutors, or list items in seconds. Chat with sellers in-app without sharing private numbers.
                </p>
              </div>

              <div className="how-step-card">
                <div className="how-step-num">3</div>
                <h3>Trade Securely on Campus</h3>
                <p>
                  Meet in public campus areas (Library, Student Center) to verify goods, or check out on-platform with verified DPO protection.
                </p>
              </div>
            </div>
          </section>

          {/* 3. Why Verification Matters Trust Banner */}
          {!user && (
            <div className="card mb" style={{ background: '#ffffff', border: '1px solid var(--color-mint-border)' }}>
              <div className="card-body spread">
                <div>
                  <h2 style={{ marginBottom: '.35rem', color: 'var(--color-primary-dark)' }}>
                    Why verification matters on campus
                  </h2>
                  <p className="muted small" style={{ maxWidth: '72ch', marginBottom: 0, fontSize: '.9rem' }}>
                    Every seller and service provider is checked against their university details before posting. Combined with transparent student reviews and direct moderator oversight, it keeps campus free from WhatsApp scammers.
                  </p>
                </div>
                <Link to="/register" className="btn primary" style={{ whiteSpace: 'nowrap' }}>
                  Create Verified Account
                </Link>
              </div>
            </div>
          )}

          {/* 4. Trending Listings Strip */}
          {trending.data?.listings?.length > 0 && (
            <section className="mt-2 mb">
              <div className="spread mb">
                <div>
                  <h2 style={{ margin: 0, color: 'var(--color-text)' }}>🔥 Trending on Campus</h2>
                  <p className="small muted" style={{ margin: '0.2rem 0 0' }}>Most viewed items this week across Zambian universities</p>
                </div>
                <Link to="/search?sort=popular" className="btn ghost sm">See all trending →</Link>
              </div>
              <ListingGrid listings={trending.data.listings} onChange={trending.reload} />
            </section>
          )}

          {featured.loading && <Spinner />}

          {/* 5. Featured Listings Preview (Row per category) */}
          {ORDER.slice(0, 3).map((key) => {
            const items = featured.data?.featured?.[key] ?? [];
            if (!items.length) return null;
            return (
              <section key={key} className="mt-2 mb">
                <div className="spread mb">
                  <div>
                    <h2 style={{ margin: 0, color: 'var(--color-text)' }}>
                      {TYPE_ICONS[key]} Featured in {TYPE_LABELS[key]}
                    </h2>
                    <p className="small muted" style={{ margin: '0.2rem 0 0' }}>
                      Latest verified student posts in {TYPE_LABELS[key].toLowerCase()}
                    </p>
                  </div>
                  <Link to={`/browse/${key}`} className="btn ghost sm">
                    Explore all {counts[key] ?? 0} →
                  </Link>
                </div>
                <ListingGrid listings={items} onChange={featured.reload} />
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
