import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Spinner, Alert } from '../components/ui.jsx';

export default function PaymentComplete() {
  const [params] = useSearchParams();
  const ref = params.get('ref') || params.get('CompanyRef') || '';
  const token = params.get('token') || params.get('TransactionToken') || params.get('TransToken') || '';

  const [loading, setLoading] = useState(true);
  const [orderData, setOrderData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const lookupRef = ref || token;
    if (!lookupRef) {
      setLoading(false);
      setError('No transaction reference or token was provided in the return URL.');
      return;
    }

    let isMounted = true;

    async function checkStatus() {
      try {
        const data = await api.get(`/payments/verify/${encodeURIComponent(lookupRef)}`);
        if (isMounted) {
          setOrderData(data);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Could not verify payment status.');
          setLoading(false);
        }
      }
    }

    checkStatus();
    return () => { isMounted = false; };
  }, [ref, token]);

  if (loading) {
    return (
      <div className="container page" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <Spinner />
        <h2 className="mt">Verifying payment with DPO Group...</h2>
        <p className="muted small">Please wait while we receive real-time confirmation from the payment gateway.</p>
      </div>
    );
  }

  const isPaid = orderData?.status === 'paid' || orderData?.order_status === 'paid';

  return (
    <div className="container page" style={{ maxWidth: 680 }}>
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{
          background: isPaid ? 'var(--brand-soft)' : 'var(--accent-soft)',
          borderBottom: '1px solid var(--line)',
          padding: '2rem 1.5rem',
          textAlign: 'center',
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: isPaid ? 'var(--brand)' : 'var(--accent)',
            color: '#fff',
            fontSize: '1.75rem',
            marginBottom: '0.75rem',
          }}>
            {isPaid ? '✓' : '⏳'}
          </div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem', color: isPaid ? 'var(--brand-dark)' : 'var(--ink)' }}>
            {isPaid ? 'Payment Confirmed' : 'Payment Processing'}
          </h1>
          <p className="small muted" style={{ marginBottom: 0 }}>
            {isPaid
              ? 'Your transaction was successfully authorized by DPO Group.'
              : 'Your payment update is being processed by the gateway.'}
          </p>
        </div>

        <div className="card-body">
          {error && <Alert tone="danger">{error}</Alert>}

          {orderData && (
            <div className="stack">
              <div className="spec-list">
                <div>
                  <div className="k">Transaction Reference</div>
                  <div className="v" style={{ fontFamily: 'var(--font-mono)', fontWeight: 650, letterSpacing: '0.04em' }}>
                    {orderData.transaction_reference}
                  </div>
                </div>
                <div>
                  <div className="k">Order Number</div>
                  <div className="v" style={{ fontFamily: 'var(--font-mono)' }}>{orderData.order_number}</div>
                </div>
                <div>
                  <div className="k">Item Purchased</div>
                  <div className="v strong">
                    <Link to={`/listing/${orderData.listing.id}`}>{orderData.listing.title}</Link>
                  </div>
                </div>
                <div>
                  <div className="k">Total Paid</div>
                  <div className="v" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--brand-dark)', fontVariantNumeric: 'tabular-nums' }}>
                    {orderData.currency_code} {Number(orderData.amount).toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="k">Payment Status</div>
                  <div className="v">
                    <span className={`badge ${isPaid ? 'ok' : 'warn'}`}>
                      {isPaid ? '✓ Paid & Settled' : orderData.status}
                    </span>
                  </div>
                </div>
                {orderData.approval_code && (
                  <div>
                    <div className="k">DPO Approval Code</div>
                    <div className="v" style={{ fontFamily: 'var(--font-mono)' }}>{orderData.approval_code}</div>
                  </div>
                )}
                {orderData.paid_at && (
                  <div>
                    <div className="k">Confirmed At</div>
                    <div className="v small muted">{new Date(orderData.paid_at).toLocaleString()}</div>
                  </div>
                )}
              </div>

              {orderData.seller && (
                <div className="panel" style={{ marginTop: '1rem' }}>
                  <h3 style={{ fontSize: '0.95rem' }}>Seller Contact for Handover</h3>
                  <div className="small">
                    <div><strong>Name:</strong> {orderData.seller.name}</div>
                    {orderData.seller.phone && <div><strong>Phone:</strong> {orderData.seller.phone}</div>}
                    <div><strong>Email:</strong> {orderData.seller.email}</div>
                  </div>
                  <p className="small muted mt" style={{ marginBottom: 0 }}>
                    Coordinate with the seller to collect or inspect your item on campus. Both parties have received email/dashboard notifications.
                  </p>
                </div>
              )}

              <div className="spread mt-2" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
                <Link to="/dashboard/orders" className="btn primary grow" style={{ textAlign: 'center' }}>
                  View in My Orders
                </Link>
                <Link to="/browse/marketplace" className="btn ghost grow" style={{ textAlign: 'center' }}>
                  Continue Shopping
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

