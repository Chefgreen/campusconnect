import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/store.jsx';
import { Empty, Modal, Spinner } from '../../components/ui.jsx';
import { dateOnly, timeAgo } from '../../lib/format.js';

export default function Orders() {
  const [tab, setTab] = useState('buyer'); // 'buyer' = purchases, 'seller' = sales
  const { data, loading, error, refresh } = useFetch(`/payments/orders?role=${tab}`, [tab]);
  const [activeReceipt, setActiveReceipt] = useState(null);

  const orders = data?.orders || [];

  return (
    <div>
      <div className="spread mb">
        <div>
          <h2>Orders & Transactions</h2>
          <p className="small muted">
            Track your marketplace purchases and sales processed securely through DPO Group.
          </p>
        </div>
      </div>

      {/* Role Tabs */}
      <div className="tab-group" style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
        <button
          type="button"
          className={`btn ${tab === 'buyer' ? 'primary' : 'ghost'}`}
          onClick={() => setTab('buyer')}
        >
          🛍️ My Purchases
        </button>
        <button
          type="button"
          className={`btn ${tab === 'seller' ? 'primary' : 'ghost'}`}
          onClick={() => setTab('seller')}
        >
          💰 My Sales
        </button>
      </div>

      {loading && <Spinner />}

      {error && (
        <div className="alert danger">
          Could not load orders: {error.message}
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <Empty
          icon={tab === 'buyer' ? '🛍️' : '💰'}
          title={tab === 'buyer' ? 'No purchases yet' : 'No sales yet'}
          action={
            tab === 'buyer' ? (
              <Link to="/browse/marketplace" className="btn primary">
                Browse Marketplace
              </Link>
            ) : (
              <Link to="/post?type=marketplace" className="btn primary">
                Post an Item for Sale
              </Link>
            )
          }
        >
          {tab === 'buyer'
            ? 'When you buy items on the marketplace using DPO Group, your receipts and order status will appear here.'
            : 'When fellow students purchase your marketplace listings online, their orders will appear here.'}
        </Empty>
      )}

      {!loading && orders.length > 0 && (
        <div className="stack">
          {orders.map((ord) => {
            const isPaid = ord.status === 'paid' || ord.payment_status === 'paid';
            const isPending = ord.status === 'pending';

            return (
              <div key={ord.id} className="card" style={{ padding: '1.25rem' }}>
                <div className="spread" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {ord.listing_image ? (
                      <img
                        src={ord.listing_image}
                        alt=""
                        style={{ width: 68, height: 68, objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                      />
                    ) : (
                      <div style={{
                        width: 68,
                        height: 68,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem',
                      }}>
                        📦
                      </div>
                    )}
                    <div>
                      <h3 style={{ marginBottom: '0.2rem' }}>
                        <Link to={`/listing/${ord.listing_id}`}>{ord.listing_title}</Link>
                      </h3>
                      <div className="small muted">
                        Order <span style={{ fontFamily: 'var(--font-mono)' }}>{ord.order_number}</span> · {timeAgo(ord.created_at)}
                      </div>
                      <div className="small muted mt" style={{ marginTop: '0.2rem' }}>
                        {tab === 'buyer' ? (
                          <span>Seller: <strong>{ord.seller_name}</strong> ({ord.seller_email})</span>
                        ) : (
                          <span>Buyer: <strong>{ord.buyer_name}</strong> ({ord.buyer_email})</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', minWidth: 160 }}>
                    <div style={{
                      fontSize: '1.25rem',
                      fontWeight: 750,
                      color: 'var(--brand-dark)',
                      fontVariantNumeric: 'tabular-nums',
                    }}>
                      {ord.currency} {Number(ord.amount).toFixed(2)}
                    </div>
                    <div className="mt" style={{ marginTop: '0.35rem' }}>
                      <span className={`badge ${isPaid ? 'ok' : isPending ? 'warn' : 'danger'}`}>
                        {isPaid ? '✓ Paid via DPO' : isPending ? '⏳ Awaiting Payment' : ord.status}
                      </span>
                    </div>
                    <div className="mt" style={{ marginTop: '0.5rem', display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                      {isPending && ord.payment_url && (
                        <a href={ord.payment_url} className="btn small primary">
                          Pay Now
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn small ghost"
                        onClick={() => setActiveReceipt(ord)}
                      >
                        Receipt
                      </button>
                    </div>
                  </div>
                </div>

                {ord.transaction_reference && (
                  <div className="small muted" style={{
                    marginTop: '0.75rem',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid var(--line)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.78rem',
                  }}>
                    <span>Tx Ref: {ord.transaction_reference}</span>
                    {ord.approval_code && <span>Approval: {ord.approval_code}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Receipt Modal */}
      {activeReceipt && (
        <Modal
          title={`Transaction Receipt — ${activeReceipt.order_number}`}
          onClose={() => setActiveReceipt(null)}
          footer={
            <button className="btn primary" onClick={() => setActiveReceipt(null)}>
              Close
            </button>
          }
        >
          <div className="spec-list">
            <div>
              <div className="k">Item</div>
              <div className="v strong">{activeReceipt.listing_title}</div>
            </div>
            <div>
              <div className="k">Order Reference</div>
              <div className="v" style={{ fontFamily: 'var(--font-mono)' }}>{activeReceipt.order_number}</div>
            </div>
            <div>
              <div className="k">Transaction Reference</div>
              <div className="v" style={{ fontFamily: 'var(--font-mono)' }}>{activeReceipt.transaction_reference || '—'}</div>
            </div>
            <div>
              <div className="k">Gateway</div>
              <div className="v">DPO Group (Direct Pay Online)</div>
            </div>
            <div>
              <div className="k">Amount & Currency</div>
              <div className="v strong" style={{ color: 'var(--brand-dark)', fontVariantNumeric: 'tabular-nums' }}>
                {activeReceipt.currency} {Number(activeReceipt.amount).toFixed(2)}
              </div>
            </div>
            <div>
              <div className="k">Status</div>
              <div className="v">
                <span className={`badge ${activeReceipt.status === 'paid' ? 'ok' : 'warn'}`}>
                  {activeReceipt.status}
                </span>
              </div>
            </div>
            {activeReceipt.approval_code && (
              <div>
                <div className="k">DPO Approval Code</div>
                <div className="v" style={{ fontFamily: 'var(--font-mono)' }}>{activeReceipt.approval_code}</div>
              </div>
            )}
            <div>
              <div className="k">Date Initiated</div>
              <div className="v">{new Date(activeReceipt.created_at).toLocaleString()}</div>
            </div>
            {activeReceipt.paid_at && (
              <div>
                <div className="k">Paid At</div>
                <div className="v">{new Date(activeReceipt.paid_at).toLocaleString()}</div>
              </div>
            )}
            <div>
              <div className="k">{tab === 'buyer' ? 'Seller Details' : 'Buyer Details'}</div>
              <div className="v small">
                {tab === 'buyer'
                  ? `${activeReceipt.seller_name} (${activeReceipt.seller_email})`
                  : `${activeReceipt.buyer_name} (${activeReceipt.buyer_email})`}
              </div>
            </div>
            {activeReceipt.delivery_note && (
              <div>
                <div className="k">Handover Note</div>
                <div className="v small">{activeReceipt.delivery_note}</div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

