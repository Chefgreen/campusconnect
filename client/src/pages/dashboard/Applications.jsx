import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useFetch, useToast } from '../../lib/store.jsx';
import { Avatar, Empty, Spinner, Stars, Tabs, VerifiedBadge } from '../../components/ui.jsx';
import { dateOnly, timeAgo } from '../../lib/format.js';

const STATUS_TONE = {
  submitted: '', reviewed: 'info', shortlisted: 'warn', accepted: 'ok', rejected: 'danger',
};
const NEXT = ['reviewed', 'shortlisted', 'accepted', 'rejected'];

export default function Applications() {
  const toast = useToast();
  const [tab, setTab] = useState('sent');
  const sent = useFetch('/applications/mine');
  const received = useFetch('/applications/received');

  const mine = sent.data?.applications ?? [];
  const theirs = received.data?.applications ?? [];

  async function setStatus(app, status) {
    try {
      await api.patch(`/applications/${app.id}`, { status });
      toast.success(`Marked as ${status}. The applicant has been notified.`);
      received.reload();
    } catch (err) { toast.error(err.message); }
  }

  async function withdraw(app) {
    try { await api.del(`/applications/${app.id}`); toast.success('Application withdrawn.'); sent.reload(); }
    catch (err) { toast.error(err.message); }
  }

  return (
    <div className="stack">
      <h2 style={{ margin: 0 }}>Job applications</h2>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'sent', label: 'Applications I sent', count: mine.length },
          { key: 'received', label: 'Applications received', count: theirs.length },
        ]}
      />

      {tab === 'sent' && (
        <>
          {sent.loading && <Spinner />}
          {!sent.loading && mine.length === 0 && (
            <Empty icon={<img src="/icons/dashboard/applications.png" alt="" className="empty-dash-icon" />} title="No applications yet" action={<Link to="/browse/job" className="btn primary">Browse opportunities</Link>}>
              Apply for part-time work and internships from the Jobs section.
            </Empty>
          )}
          {mine.map((a) => {
            const isRemoved = a.listing_status === 'removed' || !a.listing_id;
            const isClosed = a.listing_status === 'closed' || a.listing_status === 'filled';

            return (
              <div className={`card ${isRemoved ? 'removed-card' : ''}`} key={a.id} style={isRemoved ? { opacity: 0.92, borderLeft: '4px solid #ef4444' } : undefined}>
                <div className="card-body">
                  <div className="spread">
                    <div className="grow">
                      <div className="row-wrap mb" style={{ gap: '.4rem' }}>
                        <span className={`badge ${STATUS_TONE[a.status]}`}>{a.status}</span>
                        {isRemoved && (
                          <span className="badge removed" title="This job listing was removed by the employer or an administrator">
                            🚫 Job Removed
                          </span>
                        )}
                        {!isRemoved && isClosed && (
                          <span className="badge warn" title="This listing is marked as closed or filled">
                            ✓ {a.listing_status === 'filled' ? 'Position Filled' : 'Listing Closed'}
                          </span>
                        )}
                        {!isRemoved && a.listing_status !== 'active' && !isClosed && (
                          <span className="badge warn">Listing {a.listing_status}</span>
                        )}
                      </div>

                      {isRemoved ? (
                        <div className="strong muted" style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
                          <span style={{ textDecoration: 'line-through' }}>{a.title}</span>
                          <span className="small muted font-normal">(Opportunity removed)</span>
                        </div>
                      ) : (
                        <Link to={`/listing/${a.listing_id}`} className="strong">{a.title}</Link>
                      )}

                      <div className="small muted">
                        {[a.company, a.location].filter(Boolean).join(' · ')} · applied {timeAgo(a.created_at)}
                        {a.deadline ? ` · closed ${dateOnly(a.deadline)}` : ''}
                      </div>

                      <div className="row-wrap mt-sm" style={{ gap: '.4rem', alignItems: 'center' }}>
                        {a.availability && <span className="badge small">⏱ {a.availability}</span>}
                        {a.program && <span className="badge small">🎓 {a.program}{a.year_of_study ? ` (${a.year_of_study})` : ''}</span>}
                        {a.resume_url && (
                          <a href={a.resume_url} target="_blank" rel="noopener noreferrer" className="btn ghost sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }}>
                            📄 Attached CV
                          </a>
                        )}
                        {a.portfolio_url && (
                          <a href={a.portfolio_url} target="_blank" rel="noopener noreferrer" className="btn ghost sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }}>
                            🔗 Portfolio
                          </a>
                        )}
                      </div>

                      {a.skills && (
                        <div className="small muted mt-sm" style={{ fontSize: '0.8rem' }}>
                          <strong>Skills:</strong> {a.skills}
                        </div>
                      )}

                      {isRemoved && (
                        <div className="app-removed-notice">
                          <span>⚠️</span>
                          <div>
                            <strong>Opportunity no longer active:</strong> This job post has been removed by the employer or an administrator. Your submitted application details are preserved above.
                          </div>
                        </div>
                      )}

                      {a.cover_note && (
                        <div className="small mt" style={{ background: '#f8fafc', padding: '0.6rem 0.8rem', borderRadius: '6px', borderLeft: '3px solid var(--primary)' }}>
                          <em>“{a.cover_note}”</em>
                        </div>
                      )}
                    </div>

                    <div className="row-wrap" style={{ alignSelf: 'flex-start' }}>
                      {a.employer_id && <Link to={`/profile/${a.employer_id}`} className="btn sm">View employer</Link>}
                      {a.status === 'submitted' && !isRemoved && (
                        <button className="btn danger sm" onClick={() => withdraw(a)}>Withdraw</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}

      {tab === 'received' && (
        <>
          {received.loading && <Spinner />}
          {!received.loading && theirs.length === 0 && (
            <Empty icon={<img src="/icons/dashboard/applications.png" alt="" className="empty-dash-icon" />} title="No applications received">
              Applications to opportunities you post appear here with each applicant's profile and verification status.
            </Empty>
          )}
          {theirs.map((a) => {
            const isRemoved = a.listing_status === 'removed';
            const isClosed = a.listing_status === 'closed' || a.listing_status === 'filled';
            const applicantName = a.full_name || a.applicant_name;
            const applicantEmail = a.email || a.applicant_email;
            const applicantPhone = a.phone || a.applicant_phone;

            return (
              <div className="card" key={a.id} style={isRemoved ? { borderLeft: '4px solid #ef4444' } : undefined}>
                <div className="card-body">
                  <div className="spread">
                    <div className="grow">
                      <div className="row mb">
                        <Avatar user={{ full_name: applicantName, avatar_url: a.applicant_avatar }} size="sm" />
                        <Link to={`/profile/${a.applicant_id}`} className="strong">{applicantName}</Link>
                        <VerifiedBadge status={a.applicant_verification} />
                        {Number(a.applicant_rating) > 0 && <Stars value={a.applicant_rating} />}
                        {isRemoved && <span className="badge removed">Listing removed</span>}
                        {!isRemoved && isClosed && <span className="badge warn">{a.listing_status === 'filled' ? 'Position filled' : 'Listing closed'}</span>}
                      </div>
                      <div className="small muted">
                        Applied for {isRemoved ? (
                          <span style={{ textDecoration: 'line-through' }}>{a.title}</span>
                        ) : (
                          <Link to={`/listing/${a.listing_id}`}>{a.title}</Link>
                        )} · {timeAgo(a.created_at)}
                      </div>
                      <div className="small muted">
                        {[a.program, a.year_of_study && `${a.year_of_study}`, a.university].filter(Boolean).join(' · ')}
                      </div>
                      <div className="small muted">
                        <a href={`mailto:${applicantEmail}`} style={{ color: 'var(--primary)' }}>{applicantEmail}</a>
                        {applicantPhone ? ` · ` : ''}
                        {applicantPhone && <a href={`tel:${applicantPhone}`} style={{ color: 'var(--ink)' }}>{applicantPhone}</a>}
                      </div>

                      <div className="row-wrap mt-sm" style={{ gap: '.4rem', alignItems: 'center' }}>
                        {a.availability && <span className="badge small">⏱ {a.availability}</span>}
                        {a.resume_url && (
                          <a href={a.resume_url} target="_blank" rel="noopener noreferrer" className="btn sm" style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}>
                            📄 View CV / Resume
                          </a>
                        )}
                        {a.portfolio_url && (
                          <a href={a.portfolio_url} target="_blank" rel="noopener noreferrer" className="btn ghost sm" style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}>
                            🔗 Portfolio / LinkedIn
                          </a>
                        )}
                      </div>

                      {a.skills && (
                        <div className="small mt-sm" style={{ fontSize: '0.82rem' }}>
                          <strong>Skills & Strengths:</strong> <span className="muted">{a.skills}</span>
                        </div>
                      )}

                      {a.cover_note && (
                        <div className="small mt" style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '6px', borderLeft: '3px solid var(--primary)', marginTop: '0.6rem' }}>
                          <strong style={{ display: 'block', marginBottom: '0.2rem', color: 'var(--ink)' }}>Cover Note:</strong>
                          <span style={{ lineHeight: 1.45 }}>{a.cover_note}</span>
                        </div>
                      )}
                    </div>
                    <div className="stack-sm" style={{ minWidth: 160, alignSelf: 'flex-start' }}>
                      <span className={`badge ${STATUS_TONE[a.status]}`}>{a.status}</span>
                      <select
                        value={a.status}
                        onChange={(e) => setStatus(a, e.target.value)}
                        aria-label="Update application status"
                      >
                        <option value="submitted">submitted</option>
                        {NEXT.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
