import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth, useFetch, useMeta, useToast } from '../lib/store.jsx';
import {
  Alert, Avatar, BookmarkButton, Empty, Modal, Spinner, Stars, StarPicker, VerifiedBadge,
} from '../components/ui.jsx';
import {
  TYPE_ICONS, TYPE_LABELS, STATUS_LABELS, dateOnly, listingPrice, money, timeAgo,
} from '../lib/format.js';

const RESPONSE_PROMPTS = {
  marketplace: [
    'Hi, is this still available?',
    'Is the price negotiable?',
    'What condition is the item in?',
    'Can we meet on campus to inspect it?',
  ],
  accommodation: [
    'Hi, is this accommodation still available?',
    'Can I schedule a viewing this week?',
    'Are water and electricity included in the rent?',
    'What is the deposit requirement?',
  ],
  tutor: [
    'Hi, are you currently accepting new students?',
    'What days and times are you available?',
    'Can we arrange a session on campus?',
    'What are your rates for exam preparation?',
  ],
  job: [
    'Hi, is this position still open?',
    'Are the hours flexible for students?',
    'Can I submit my CV directly to you?',
    'Is this role on-campus or remote?',
  ],
  roommate: [
    'Hi, is the roommate spot still open?',
    'Can I come by to view the place and meet?',
    'What are the estimated shared monthly costs?',
  ],
  lostfound: [
    'Hi, I think this might belong to me! Can I verify details?',
    'Where on campus can I collect this from you?',
  ],
};

/** Module-specific specification rows (1.4.1 "Category-Specific Fields"). */
function specs(l) {
  const rows = [];
  const add = (k, v) => { if (v !== null && v !== undefined && v !== '') rows.push([k, v]); };

  add('Category', l.category);
  add('Location', l.location);

  switch (l.type) {
    case 'marketplace':
      add('Condition', l.item_condition);
      break;
    case 'accommodation':
      add('Bedrooms', l.bedrooms);
      add('Bathrooms', l.bathrooms);
      add('Furnished', l.furnished === null ? null : l.furnished ? 'Yes' : 'No');
      add('Amenities', l.amenities);
      break;
    case 'tutor':
      add('Subject(s)', l.subject);
      add('Level', l.level);
      add('Qualifications', l.qualifications);
      add('Availability', l.availability);
      break;
    case 'job':
      add('Employer', l.company);
      add('Type', l.job_type);
      add('Application deadline', l.deadline ? dateOnly(l.deadline) : null);
      add('Requirements', l.requirements);
      add('How to apply', l.apply_instructions);
      break;
    case 'roommate':
      add('Budget', l.budget_min || l.budget_max
        ? `${money(l.budget_min) ?? '—'} – ${money(l.budget_max) ?? '—'} per month` : null);
      add('Gender preference', l.gender_pref);
      add('Preferred move-in', l.move_in_date ? dateOnly(l.move_in_date) : null);
      add('Lifestyle', l.lifestyle);
      break;
    case 'lostfound':
      add('Date lost / found', l.item_date ? dateOnly(l.item_date) : null);
      break;
    default:
      break;
  }
  add('Contact', l.contact_info);
  return rows;
}

export default function ListingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const meta = useMeta();
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(`/listings/${id}`, [id]);

  const [active, setActive] = useState(0);
  const [isLightbox, setIsLightbox] = useState(false);
  const [touchPos, setTouchPos] = useState({ x: 0, y: 0 });

  const [dialog, setDialog] = useState(null);   // 'message' | 'report' | 'review' | 'apply'
  const [message, setMessage] = useState('');
  const [report, setReport] = useState({ reason: '', details: '' });
  const [review, setReview] = useState({ rating: 5, comment: '' });
  const [busy, setBusy] = useState(false);
  const [appForm, setAppForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    program: '',
    year_of_study: '',
    availability: 'Part-time (15-20 hrs/week)',
    skills: '',
    portfolio_url: '',
    resume_url: '',
    cover_note: '',
  });

  const [checkoutForm, setCheckoutForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    delivery_note: '',
  });

  const imagesCount = data?.listing?.images?.length ?? 0;

  // Continuous auto slideshow with 2.5 second intervals (resets cleanly on manual slide change)
  useEffect(() => {
    if (imagesCount <= 1 || isLightbox) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % imagesCount);
    }, 2500);
    return () => clearInterval(timer);
  }, [active, imagesCount, isLightbox]);

  useEffect(() => {
    const onKey = (e) => {
      if (imagesCount <= 1) return;
      if (e.key === 'ArrowLeft') setActive((prev) => (prev - 1 + imagesCount) % imagesCount);
      if (e.key === 'ArrowRight') setActive((prev) => (prev + 1) % imagesCount);
      if (e.key === 'Escape') setIsLightbox(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [imagesCount]);

  useEffect(() => {
    if (data?.listing?.title) {
      document.title = `${data.listing.title} | Campus Connect`;
      const descEl = document.querySelector('meta[name="description"]');
      if (descEl && data.listing.description) {
        descEl.setAttribute('content', data.listing.description.slice(0, 160));
      }
    }
  }, [data?.listing]);

  if (loading || (!data && !error)) return <div className="container page"><Spinner /></div>;
  if (error) {
    return (
      <div className="container page">
        <Empty icon="🚫" title={error} action={<Link to="/" className="btn primary">Back to home</Link>} />
      </div>
    );
  }

  const l = data.listing;
  const mine = user?.id === l.user_id;
  const def = meta?.listing_types?.[l.type];
  const price = listingPrice(l);
  const images = l.images ?? [];

  const guard = () => {
    if (!user) { navigate('/login', { state: { from: `/listing/${id}` } }); return false; }
    return true;
  };

  async function toggleFav() {
    if (!guard()) return;
    try {
      const res = await api.post(`/favorites/${l.id}/toggle`);
      toast.success(res.is_favorite ? 'Saved to favourites.' : 'Removed from favourites.');
      reload();
    } catch (err) { toast.error(err.message); }
  }

  async function send(e, action) {
    e.preventDefault();
    setBusy(true);
    try {
      await action();
      setDialog(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  function openCheckout() {
    if (!guard()) return;
    setCheckoutForm({
      customer_name: user?.full_name || '',
      customer_email: user?.email || '',
      customer_phone: user?.phone || '',
      delivery_note: '',
    });
    setDialog('checkout');
  }

  async function handleInitiatePayment(e) {
    if (e?.preventDefault) e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post('/payments/initialize', {
        listing_id: l.id,
        customer_name: checkoutForm.customer_name,
        customer_email: checkoutForm.customer_email,
        customer_phone: checkoutForm.customer_phone,
        delivery_note: checkoutForm.delivery_note,
        currency: l.price_unit,
      });

      toast.success('Redirecting to DPO Payment Gateway...');
      if (res.transaction?.payment_url) {
        window.location.href = res.transaction.payment_url;
      } else {
        navigate(`/payment/complete?ref=${encodeURIComponent(res.transaction.transaction_reference)}`);
      }
    } catch (err) {
      toast.error(err.message || 'Payment initiation failed.');
      setBusy(false);
    }
  }

  function openApply() {
    if (!guard()) return;
    setAppForm({
      full_name: user?.full_name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      program: user?.program || '',
      year_of_study: user?.year_of_study ? `Year ${user.year_of_study}` : 'Year 3',
      availability: 'Part-time (15-20 hrs/week)',
      skills: '',
      portfolio_url: '',
      resume_url: '',
      cover_note: '',
    });
    setDialog('apply');
  }

  const prevImage = (e) => {
    e?.stopPropagation();
    if (images.length <= 1) return;
    setActive((prev) => (prev - 1 + images.length) % images.length);
  };

  const nextImage = (e) => {
    e?.stopPropagation();
    if (images.length <= 1) return;
    setActive((prev) => (prev + 1) % images.length);
  };

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      setTouchPos({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    }
  };
  const handleTouchEnd = (e) => {
    if (!e.changedTouches || e.changedTouches.length === 0) return;
    const diffX = touchPos.x - e.changedTouches[0].clientX;
    const diffY = touchPos.y - e.changedTouches[0].clientY;
    if (Math.abs(diffX) > 35 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0) nextImage();
      else prevImage();
    }
  };

  return (
    <div className="container page listing-detail-page">
      <div className="small muted mb">
        <Link to={`/browse/${l.type}`} viewTransition>{TYPE_ICONS[l.type]} {TYPE_LABELS[l.type]}</Link>
        {l.category && <> · {l.category}</>}
      </div>

      {l.status !== 'active' && (
        <Alert tone={l.status === 'removed' ? 'error' : 'warn'}>
          This listing is marked as <strong>{STATUS_LABELS[l.status]}</strong>.
          {mine && l.status === 'archived' && ' Renew it from your dashboard to make it visible again.'}
        </Alert>
      )}

      <div className="detail-grid">
        {/* ---------------- main column ---------------- */}
        <div className="stack">
          <div className="gallery">
            <div
              className="main"
              onClick={() => images.length > 0 && setIsLightbox(true)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              title={images.length > 0 ? 'Click to view full screen' : ''}
            >
              {images.length > 0 ? (
                <>
                  <div
                    className="gallery-backdrop"
                    style={{ backgroundImage: `url(${images[active]?.url})` }}
                  />
                  <img
                    key={active}
                    className="main-img"
                    src={images[active]?.url}
                    alt={`${l.title} photo ${active + 1}`}
                  />

                  {/* Previous & Next buttons for PC / cursor users */}
                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="gallery-nav-btn prev"
                        onClick={prevImage}
                        aria-label="Previous image"
                        title="Previous photo (←)"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        className="gallery-nav-btn next"
                        onClick={nextImage}
                        aria-label="Next image"
                        title="Next photo (→)"
                      >
                        ›
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    className="gallery-expand-btn"
                    onClick={(e) => { e.stopPropagation(); setIsLightbox(true); }}
                    aria-label="Full screen view"
                    title="View full screen"
                  >
                    ⛶
                  </button>

                  {images.length > 1 && (
                    <div className="gallery-badge">
                      📷 {active + 1} / {images.length}
                    </div>
                  )}

                  {images.length > 1 && (
                    <div className="gallery-dots">
                      {images.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          className={`gallery-dot${i === active ? ' on' : ''}`}
                          onClick={(e) => { e.stopPropagation(); setActive(i); }}
                          aria-label={`Go to slide ${i + 1}`}
                        />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="placeholder">
                  <span className="type-icon">{TYPE_ICONS[l.type]}</span>
                  <span className="small muted">No photos provided</span>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="thumbs">
                {images.map((img, i) => (
                  <button
                    key={img.id || i}
                    type="button"
                    className={i === active ? 'on' : ''}
                    onClick={() => setActive(i)}
                    aria-label={`View photo ${i + 1}`}
                  >
                    <img src={img.url} alt={`${l.title} thumbnail ${i + 1}`} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-body">
              <div className="spread" style={{ alignItems: 'flex-start' }}>
                <h1 style={{ marginBottom: '.3rem' }}>{l.title}</h1>
                <BookmarkButton
                  checked={l.is_favorite}
                  onChange={toggleFav}
                  showLabel={true}
                />
              </div>
              {price && <div style={{ fontSize: '1.5rem', fontWeight: 750, color: 'var(--brand-dark)' }}>{price}</div>}
              <div className="row-wrap small muted mt">
                <span className="loc-meta">
                  <img src="/icons/location.png" alt="" className="loc-icon" style={{ width: 16, height: 16 }} />
                  <span>{l.location || 'Location not given'}</span>
                </span>
                <span>· Posted {timeAgo(l.created_at)}</span>
                <span>· 👁 {l.views} views</span>
                <span>· ♥ {l.favorite_count} saved</span>
                {l.type === 'job' && <span>· 📄 {l.application_count} applicants</span>}
              </div>

              <h3 className="mt-2">Description</h3>
              <p style={{ whiteSpace: 'pre-wrap' }}>{l.description}</p>

              <h3 className="mt-2">Details</h3>
              <div className="spec-list">
                {specs(l).map(([k, v]) => (
                  <div key={k}>
                    <div className="k">{k}</div>
                    <div className="v">{String(v)}</div>
                  </div>
                ))}
              </div>

              {l.expires_at && l.status === 'active' && (
                <p className="small muted mt">This listing expires on {dateOnly(l.expires_at)}.</p>
              )}
            </div>
          </div>

          <div className="alert ok small" style={{ marginBottom: 0 }}>
            <strong>Secure on-platform payments.</strong> Transactions on the marketplace are protected and processed via <strong>DPO Group</strong>. Meet in a public place on campus to exchange items after order confirmation.
          </div>
        </div>

        {/* ---------------- sidebar ---------------- */}
        <div className="stack">
          <div className="card">
            <div className="card-body">
              <h3>Posted by</h3>
              <Link to={`/profile/${l.user_id}`} className="row mt" style={{ color: 'inherit' }}>
                <Avatar user={{ full_name: l.seller_name, avatar_url: l.seller_avatar }} />
                <div>
                  <div className="strong">{l.seller_name}</div>
                  <div className="small muted">{l.seller_university || 'Campus Connect member'}</div>
                </div>
              </Link>
              <div className="row-wrap mt">
                <VerifiedBadge status={l.seller_verification} />
                {Number(l.seller_rating) > 0
                  ? <Stars value={l.seller_rating} count={l.seller_review_count} />
                  : <span className="small muted">No reviews yet</span>}
              </div>
              <div className="small muted mt">Member since {dateOnly(l.seller_joined)}</div>

              {!mine && (
                <div className="stack-sm mt">
                  {l.status === 'sold' && (
                    <div className="badge danger block" style={{ textAlign: 'center', padding: '0.6rem', fontSize: '0.9rem' }}>
                      ✓ Item Sold
                    </div>
                  )}

                  {l.status === 'active' && Number(l.price) > 0 && (
                    <button
                      className="btn primary block"
                      style={{
                        background: 'var(--brand)',
                        borderColor: 'var(--brand)',
                        fontWeight: 650,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                      }}
                      onClick={openCheckout}
                    >
                      <span>💳</span>
                      <span>Buy Now — Pay with DPO</span>
                    </button>
                  )}

                  <button className={`btn ${l.status === 'active' && Number(l.price) > 0 ? 'ghost' : 'primary'} block`} onClick={() => guard() && setDialog('message')}>
                    ✉️ Message {l.seller_name.split(' ')[0]}
                  </button>

                  {l.type === 'job' && (
                    l.my_application
                      ? <div className="alert ok small" style={{ marginBottom: 0 }}>
                          You applied {timeAgo(l.my_application.created_at)} — status: <strong>{l.my_application.status}</strong>.
                        </div>
                      : <button
                          className="btn block"
                          disabled={l.status !== 'active'}
                          onClick={openApply}
                        >📄 Apply for this opportunity</button>
                  )}

                  <button className="btn block" onClick={() => guard() && setDialog('review')}>
                    ★ Leave a review
                  </button>
                  <button className="btn ghost block small" onClick={() => guard() && setDialog('report')}>
                    🚩 Report this listing
                  </button>
                </div>
              )}

              {mine && (
                <div className="stack-sm mt">
                  <Link to={`/post?edit=${l.id}`} className="btn block">✏️ Edit listing</Link>
                  <Link to="/dashboard/listings" className="btn ghost block">Manage my listings</Link>
                </div>
              )}
            </div>
          </div>

          {l.contact_info && (
            <div className="panel">
              <h3>Direct contact</h3>
              <p className="small" style={{ marginBottom: 0 }}>{l.contact_info}</p>
            </div>
          )}
        </div>
      </div>

      {/* ---------------- dialogs ---------------- */}
      {dialog === 'checkout' && (
        <Modal
          title={`Order Checkout — ${l.title}`}
          onClose={() => setDialog(null)}
          wide
          footer={<>
            <button className="btn" type="button" onClick={() => setDialog(null)}>Cancel</button>
            <button
              className="btn primary"
              type="button"
              disabled={busy || !checkoutForm.customer_name.trim() || !checkoutForm.customer_email.trim() || !checkoutForm.customer_phone.trim()}
              onClick={handleInitiatePayment}
              style={{ fontWeight: 650, display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {busy ? <Spinner /> : <><span>💳 Proceed to DPO Pay</span> <span style={{ opacity: 0.9 }}>({listingPrice(l)})</span></>}
            </button>
          </>}
        >
          <div className="stack">
            {/* Order Summary Box */}
            <div style={{
              background: 'var(--brand-soft)',
              border: '1px solid rgba(15, 118, 110, 0.2)',
              borderRadius: 'var(--radius-sm)',
              padding: '1rem 1.25rem',
            }}>
              <div className="spread" style={{ alignItems: 'baseline' }}>
                <div>
                  <div className="small muted">Item to Purchase</div>
                  <div className="strong" style={{ fontSize: '1.1rem' }}>{l.title}</div>
                  <div className="small muted">Seller: {l.seller_name} ({l.seller_university || 'Campus Member'})</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="small muted">Total Amount</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 750, color: 'var(--brand-dark)', fontVariantNumeric: 'tabular-nums' }}>
                    {listingPrice(l)}
                  </div>
                </div>
              </div>
            </div>

            {/* Gateway Specification Notice */}
            <div className="panel" style={{ padding: '0.85rem 1rem' }}>
              <div className="spread" style={{ alignItems: 'center' }}>
                <span className="small strong">DPO Group Payment Gateway</span>
                <span className="badge ok" style={{ fontSize: '0.72rem' }}>Verified Gateway</span>
              </div>
              <div className="small muted mt" style={{ marginTop: '0.4rem', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.4rem' }}>
                <div>Category / Service Type: <strong>{l.category || 'Marketplace'}</strong></div>
                <div>Currency Code: <strong>{l.price_unit || 'ZMW'} (ISO 4217)</strong></div>
                <div>Merchant Token: <span style={{ fontFamily: 'var(--font-mono)' }}>Configured</span></div>
                <div>Transaction Reference: <span style={{ fontFamily: 'var(--font-mono)' }}>Dynamic Alphanumeric</span></div>
              </div>
            </div>

            {/* Buyer Contact Form */}
            <form onSubmit={handleInitiatePayment} className="stack-sm">
              <h3 style={{ fontSize: '0.95rem', marginBottom: '0.2rem' }}>Buyer & Handover Details</h3>

              <div className="row" style={{ gap: '0.75rem' }}>
                <label className="field grow">
                  <span className="small strong">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={checkoutForm.customer_name}
                    onChange={(e) => setCheckoutForm({ ...checkoutForm, customer_name: e.target.value })}
                    placeholder="Your full name"
                  />
                </label>

                <label className="field grow">
                  <span className="small strong">Phone Number *</span>
                  <input
                    type="tel"
                    required
                    value={checkoutForm.customer_phone}
                    onChange={(e) => setCheckoutForm({ ...checkoutForm, customer_phone: e.target.value })}
                    placeholder="e.g. 0971234567"
                  />
                </label>
              </div>

              <label className="field">
                <span className="small strong">Email Address *</span>
                <input
                  type="email"
                  required
                  value={checkoutForm.customer_email}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, customer_email: e.target.value })}
                  placeholder="student@university.ac.zm"
                />
              </label>

              <label className="field">
                <span className="small strong">Campus Handover Note (Optional)</span>
                <textarea
                  rows={2}
                  value={checkoutForm.delivery_note}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, delivery_note: e.target.value })}
                  placeholder="e.g. Can meet near the Main Library after 2 PM or inside the Student Union."
                />
              </label>

              <div className="small muted mt" style={{ fontSize: '0.78rem' }}>
                🔒 <strong>Direct Pay Online Security:</strong> Upon clicking proceed, you will be redirected to the secure DPO gateway to enter your card or mobile money details. Once authorized, DPO sends real-time confirmation to verify your order and notify the seller.
              </div>
            </form>
          </div>
        </Modal>
      )}

      {dialog === 'message' && (
        <Modal
          title={`Message ${l.seller_name}`}
          onClose={() => setDialog(null)}
          footer={<>
            <button className="btn" onClick={() => setDialog(null)}>Cancel</button>
            <button
              className="btn primary"
              disabled={busy || !message.trim() || message.length > 1000}
              onClick={(e) => send(e, async () => {
                const res = await api.post('/messages', { recipient_id: l.user_id, listing_id: l.id, body: message.trim() });
                toast.success('Message sent.');
                setMessage('');
                navigate(`/dashboard/messages/${res.thread_key}`);
              })}
            >Send message</button>
          </>}
        >
          <p className="small muted">About: <strong>{l.title}</strong></p>

          <div className="prompt-chips-wrap">
            <div className="prompt-chips-label">
              <span>💡 Suggested questions</span>
            </div>
            <div className="prompt-chips">
              {(RESPONSE_PROMPTS[l.type] || RESPONSE_PROMPTS.marketplace).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`prompt-chip ${message === p ? 'active' : ''}`}
                  onClick={() => setMessage(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="msg-text">Your message</label>
            <textarea
              id="msg-text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message here…"
              maxLength={1000}
              rows={4}
              autoFocus
            />
            <div className={`char-counter ${message.length > 900 ? (message.length > 1000 ? 'at-limit' : 'near-limit') : ''}`}>
              {message.length} / 1000
            </div>
          </div>

          <p className="small muted" style={{ marginBottom: 0 }}>
            Messages stay inside Campus Connect, so you do not need to share your phone number publicly.
          </p>
        </Modal>
      )}

      {dialog === 'apply' && (
        <Modal
          title="Apply for this opportunity"
          wide
          onClose={() => setDialog(null)}
          footer={<>
            <button className="btn" type="button" onClick={() => setDialog(null)}>Cancel</button>
            <button
              className="btn primary"
              disabled={busy || !appForm.full_name.trim() || !appForm.email.trim() || !appForm.cover_note.trim() || appForm.cover_note.length > 2000}
              onClick={(e) => send(e, async () => {
                if (!appForm.full_name.trim()) throw new Error('Please enter your full name.');
                if (!appForm.email.trim() || !appForm.email.includes('@')) throw new Error('Please enter a valid email address.');
                if (!appForm.cover_note.trim()) throw new Error('Please include a cover note/message to the employer.');
                await api.post('/applications', {
                  listing_id: l.id,
                  full_name: appForm.full_name.trim(),
                  email: appForm.email.trim(),
                  phone: appForm.phone.trim(),
                  program: appForm.program.trim(),
                  year_of_study: appForm.year_of_study.trim(),
                  availability: appForm.availability.trim(),
                  skills: appForm.skills.trim(),
                  portfolio_url: appForm.portfolio_url.trim(),
                  resume_url: appForm.resume_url.trim(),
                  cover_note: appForm.cover_note.trim(),
                });
                toast.success('Application submitted successfully!');
                setDialog(null);
                reload();
              })}
            >
              {busy ? 'Submitting…' : 'Submit application'}
            </button>
          </>}
        >
          <div className="card-soft mb" style={{ padding: '0.8rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--line)' }}>
            <div className="strong" style={{ color: 'var(--ink)' }}>{l.title}</div>
            <div className="small muted">
              {[l.company, l.location, l.job_type].filter(Boolean).join(' · ')}
            </div>
          </div>

          <form onSubmit={(e) => e.preventDefault()} className="stack-sm">
            <h4 style={{ margin: '0.5rem 0 0.25rem', fontSize: '0.92rem', color: 'var(--ink)' }}>1. Applicant Information</h4>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="app_full_name">Full name *</label>
                <input
                  id="app_full_name"
                  value={appForm.full_name}
                  onChange={(e) => setAppForm((f) => ({ ...f, full_name: e.target.value }))}
                  placeholder="e.g. Chanda Mulenga"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="app_email">Student / Contact email *</label>
                <input
                  id="app_email"
                  type="email"
                  value={appForm.email}
                  onChange={(e) => setAppForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="e.g. cmulenga@student.unilus.ac.zm"
                  required
                />
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label htmlFor="app_phone">Phone number</label>
                <input
                  id="app_phone"
                  value={appForm.phone}
                  onChange={(e) => setAppForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+260 97 1234567"
                />
              </div>
              <div className="field">
                <label htmlFor="app_program">Degree / Programme</label>
                <input
                  id="app_program"
                  value={appForm.program}
                  onChange={(e) => setAppForm((f) => ({ ...f, program: e.target.value }))}
                  placeholder="e.g. BSc Information Technology"
                />
              </div>
              <div className="field">
                <label htmlFor="app_year">Year of study</label>
                <select
                  id="app_year"
                  value={appForm.year_of_study}
                  onChange={(e) => setAppForm((f) => ({ ...f, year_of_study: e.target.value }))}
                >
                  <option value="">Select year…</option>
                  <option value="Year 1">Year 1</option>
                  <option value="Year 2">Year 2</option>
                  <option value="Year 3">Year 3</option>
                  <option value="Year 4">Year 4</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="Recent Graduate">Recent Graduate</option>
                </select>
              </div>
            </div>

            <h4 style={{ margin: '0.8rem 0 0.25rem', fontSize: '0.92rem', color: 'var(--ink)' }}>2. Availability & Skills</h4>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="app_availability">Work availability</label>
                <select
                  id="app_availability"
                  value={appForm.availability}
                  onChange={(e) => setAppForm((f) => ({ ...f, availability: e.target.value }))}
                >
                  <option value="Part-time (10-15 hrs/week)">Part-time (10–15 hrs/week)</option>
                  <option value="Part-time (15-20 hrs/week)">Part-time (15–20 hrs/week)</option>
                  <option value="Flexible / After Classes">Flexible / After Classes</option>
                  <option value="Weekends Only">Weekends Only</option>
                  <option value="Full-time / Vacation">Full-time / Vacation</option>
                  <option value="Immediate Start">Immediate Start</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="app_skills">Key skills & strengths</label>
                <input
                  id="app_skills"
                  value={appForm.skills}
                  onChange={(e) => setAppForm((f) => ({ ...f, skills: e.target.value }))}
                  placeholder="e.g. JavaScript, Excel, Technical Support, Graphic Design"
                />
              </div>
            </div>

            <h4 style={{ margin: '0.8rem 0 0.25rem', fontSize: '0.92rem', color: 'var(--ink)' }}>3. Credentials & Links (Optional)</h4>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="app_portfolio">Portfolio / LinkedIn / GitHub</label>
                <input
                  id="app_portfolio"
                  value={appForm.portfolio_url}
                  onChange={(e) => setAppForm((f) => ({ ...f, portfolio_url: e.target.value }))}
                  placeholder="https://linkedin.com/in/... or portfolio URL"
                />
              </div>
              <div className="field">
                <label htmlFor="app_resume">Resume / CV document link</label>
                <input
                  id="app_resume"
                  value={appForm.resume_url}
                  onChange={(e) => setAppForm((f) => ({ ...f, resume_url: e.target.value }))}
                  placeholder="https://drive.google.com/... or cloud CV link"
                />
              </div>
            </div>

            <h4 style={{ margin: '0.8rem 0 0.25rem', fontSize: '0.92rem', color: 'var(--ink)' }}>4. Cover Note / Statement of Interest *</h4>
            <div className="field">
              <textarea
                id="app_cover"
                value={appForm.cover_note}
                onChange={(e) => setAppForm((f) => ({ ...f, cover_note: e.target.value }))}
                placeholder="Explain why you suit this role, key projects or coursework, and what makes you a standout candidate."
                maxLength={2000}
                rows={5}
                required
              />
              <div className={`char-counter ${appForm.cover_note.length > 1900 ? 'near-limit' : ''}`}>
                {appForm.cover_note.length} / 2000
              </div>
            </div>
            <p className="small muted" style={{ margin: 0 }}>
              🔒 Your contact and academic details will be securely shared with the employer for this job posting.
            </p>
          </form>
        </Modal>
      )}

      {dialog === 'review' && (
        <Modal
          title={`Review ${l.seller_name}`}
          onClose={() => setDialog(null)}
          footer={<>
            <button className="btn" onClick={() => setDialog(null)}>Cancel</button>
            <button
              className="btn primary"
              disabled={busy || !review.rating || (review.comment && review.comment.trim().length > 0 && review.comment.trim().length < 5)}
              onClick={(e) => send(e, async () => {
                if (!review.rating) return toast.error('Please pick a star rating.');
                await api.post('/reviews', {
                  reviewee_id: l.user_id, listing_id: l.id, rating: review.rating, comment: review.comment.trim(),
                });
                toast.success('Thank you — your review is public on their profile.');
                setReview({ rating: 5, comment: '' });
              })}
            >Publish review</button>
          </>}
        >
          <p className="small muted">
            Review only after you have actually dealt with this person. Ratings are public and help other students
            decide who to trust.
          </p>
          <div className="field">
            <label>Your rating (required)</label>
            <StarPicker value={review.rating} onChange={(rating) => setReview({ ...review, rating })} />
          </div>
          <div className="field">
            <label htmlFor="rc">Comment (optional, min. 5 characters)</label>
            <textarea
              id="rc"
              value={review.comment}
              onChange={(e) => setReview({ ...review, comment: e.target.value })}
              placeholder="Was the listing accurate? Did they turn up on time?"
              maxLength={1000}
              rows={3}
            />
            {review.comment && review.comment.trim().length > 0 && review.comment.trim().length < 5 && (
              <div className="field-error-msg">⚠️ Review comment must be at least 5 characters.</div>
            )}
            <div className="char-counter">{review.comment.length} / 1000</div>
          </div>
        </Modal>
      )}

      {dialog === 'report' && (
        <Modal
          title="Report this listing"
          onClose={() => setDialog(null)}
          footer={<>
            <button className="btn" onClick={() => setDialog(null)}>Cancel</button>
            <button
              className="btn danger"
              disabled={busy || !report.reason || (report.details && report.details.trim().length > 0 && report.details.trim().length < 5)}
              onClick={(e) => send(e, async () => {
                if (!report.reason) return toast.error('Please choose a reason for reporting.');
                await api.post('/reports', {
                  target_type: 'listing', target_id: l.id, reason: report.reason, details: report.details.trim(),
                });
                toast.success('Report submitted. An administrator will review it.');
                setReport({ reason: '', details: '' });
              })}
            >Submit report</button>
          </>}
        >
          <div className="field">
            <label htmlFor="rr">Reason (required)</label>
            <select id="rr" value={report.reason} onChange={(e) => setReport({ ...report, reason: e.target.value })} required>
              <option value="">Choose a reason…</option>
              {(meta?.report_reasons ?? []).map((r) => <option key={r}>{r}</option>)}
            </select>
            {!report.reason && <div className="field-error-msg">Please select a reason.</div>}
          </div>
          <div className="field">
            <label htmlFor="rd">What happened? (details help administrators investigate)</label>
            <textarea
              id="rd"
              value={report.details}
              onChange={(e) => setReport({ ...report, details: e.target.value })}
              placeholder="Give the administrator enough detail to act on."
              maxLength={1000}
              rows={3}
            />
            <div className="char-counter">{report.details.length} / 1000</div>
          </div>
        </Modal>
      )}

      {/* Lightbox full-size viewer */}
      {isLightbox && images.length > 0 && (
        <div className="lightbox-modal" onClick={() => setIsLightbox(false)}>
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setIsLightbox(false)}
            aria-label="Close"
          >
            ✕
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                className="gallery-nav-btn prev"
                style={{ left: 24, zIndex: 1010 }}
                onClick={prevImage}
                aria-label="Previous image"
              >
                ‹
              </button>
              <button
                type="button"
                className="gallery-nav-btn next"
                style={{ right: 24, zIndex: 1010 }}
                onClick={nextImage}
                aria-label="Next image"
              >
                ›
              </button>
            </>
          )}
          <div className="lightbox-img-wrap" onClick={(e) => e.stopPropagation()}>
            <img
              src={images[active]?.url}
              alt={l.title}
              className="lightbox-img"
            />
          </div>
          <div className="gallery-badge" style={{ bottom: 24, right: 'auto' }}>
            📷 {active + 1} of {images.length}
          </div>
        </div>
      )}
    </div>
  );
}
