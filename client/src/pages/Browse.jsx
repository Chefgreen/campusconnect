import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { qs } from '../lib/api.js';
import { useFetch, useMeta, useAuth } from '../lib/store.jsx';
import Filters from '../components/Filters.jsx';
import { ListingGrid } from '../components/ListingCard.jsx';
import { Empty, Pagination, Spinner, Alert, Modal } from '../components/ui.jsx';
import { TYPE_ICONS, TYPE_LABELS } from '../lib/format.js';

const SORTS = [
  ['newest', 'Newest first'],
  ['oldest', 'Oldest first'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Best rated sellers'],
  ['popular', 'Most viewed'],
];

export default function Browse() {
  const { type = 'marketplace' } = useParams();
  const meta = useMeta();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const values = useMemo(() => Object.fromEntries(params.entries()), [params]);
  const def = meta?.listing_types?.[type];

  const path = `/listings${qs({ ...values, type, limit: 12 })}`;
  const { data, loading, error, reload } = useFetch(path, [type, params.toString()]);

  const update = (next) => {
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== '' && v !== undefined && v !== null));
    setParams(clean, { replace: true });
  };

  const activeFiltersCount = Object.entries(values)
    .filter(([k, v]) => !['page', 'sort', 'type', 'limit'].includes(k) && v !== '' && v !== undefined).length;

  if (!def && meta) {
    return (
      <div className="container page">
        <Empty icon="🤔" title="Unknown section" action={<Link to="/" className="btn primary">Back to home</Link>} />
      </div>
    );
  }

  const listings = data?.listings ?? [];

  return (
    <div className="marketplace-page">
      {/* ── Page 3: Marketplace Top Section (Plain Light Background, Solid Nav) ── */}
      <div className="marketplace-top-header">
        <div className="container">
          <div className="marketplace-header-row">
            <div className="marketplace-title-wrap">
              <h1>
                {type === 'marketplace'
                  ? 'Campus Marketplace'
                  : (<>{TYPE_LABELS[type]}</>)}
              </h1>
              <p>
                {type === 'marketplace'
                  ? 'Buy & sell textbooks, electronics, dorm essentials, and student gear with verified peers.'
                  : def?.blurb}
              </p>
            </div>

            <div className="row" style={{ gap: '0.75rem' }}>
              {/* Mobile Filter Toggle Button */}
              <button
                type="button"
                className="mobile-filter-trigger"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <span>⚙️ Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="badge ok" style={{ fontSize: '0.72rem' }}>{activeFiltersCount}</span>
                )}
              </button>

              {user && (
                <Link to={`/post?type=${type}`} className="btn primary">
                  + Post {def?.singular ?? 'Listing'}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="with-side">
          {/* Desktop Filter Sidebar */}
          <aside className="filters-desktop-wrap">
            <Filters
              type={type}
              values={values}
              onChange={update}
              onReset={() => setParams({}, { replace: true })}
            />
          </aside>

          {/* Main Area: Grid of Listing Cards */}
          <main className="marketplace-main-content">
            <div className="spread mb" style={{ alignItems: 'center' }}>
              <span className="small muted" style={{ fontWeight: 500 }}>
                {loading ? 'Searching campus listings…' : `${data?.pagination?.total ?? 0} listing${data?.pagination?.total === 1 ? '' : 's'} available`}
              </span>

              <div className="row" style={{ gap: '0.45rem' }}>
                <label htmlFor="sort" className="small muted" style={{ margin: 0 }}>Sort by</label>
                <select
                  id="sort"
                  value={values.sort ?? 'newest'}
                  onChange={(e) => update({ ...values, sort: e.target.value, page: 1 })}
                  style={{ width: 'auto', fontSize: '.85rem', padding: '.4rem .65rem', borderRadius: 'var(--radius-sm)' }}
                >
                  {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
            </div>

            <Alert tone="error">{error}</Alert>

            {loading && <Spinner />}

            {!loading && listings.length === 0 && (
              <Empty
                icon={({ marketplace: '🛒', accommodation: '🏠', tutor: '📚', job: '💼', roommate: '🤝', lostfound: '🔍' })[type] || '📦'}
                title="No listings match your search"
                action={<button className="btn primary" onClick={() => setParams({}, { replace: true })}>Clear all filters</button>}
              >
                Try widening your price range, clearing your campus location, or check back later as fellow students post daily.
              </Empty>
            )}

            {/* 4-column responsive grid (4 on desktop, 2 on tablet, 1-2 on mobile) */}
            {listings.length > 0 && (
              <ListingGrid listings={listings} onChange={reload} />
            )}

            {/* Pagination Controls */}
            <Pagination
              pagination={data?.pagination}
              onPage={(p) => {
                update({ ...values, page: p });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </main>
        </div>
      </div>

      {/* Floating "Post a Listing" Green Button */}
      <Link
        to={`/post?type=${type}`}
        className="floating-post-btn"
        aria-label="Post a listing on Campus Connect"
      >
        <span>+</span>
        <span>Post a Listing</span>
      </Link>

      {/* Mobile Slide-Up / Modal Filter Drawer */}
      {mobileFiltersOpen && (
        <Modal
          title={`Filter ${TYPE_LABELS[type]}`}
          onClose={() => setMobileFiltersOpen(false)}
          action={
            <button className="btn primary" onClick={() => setMobileFiltersOpen(false)}>
              Apply Filters ({data?.pagination?.total ?? 0})
            </button>
          }
        >
          <Filters
            type={type}
            values={values}
            onChange={update}
            onReset={() => {
              setParams({}, { replace: true });
              setMobileFiltersOpen(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
