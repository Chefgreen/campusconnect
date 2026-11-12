import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Alert, Spinner } from '../components/ui.jsx';

export default function PaymentSimulate() {
  const { reference } = useParams();
  const [params] = useSearchParams();
  const transToken = params.get('transToken') || '';
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [method, setMethod] = useState('card');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await api.get(`/payments/verify/${encodeURIComponent(reference)}`);
        if (active) {
          setOrder(data);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not load transaction details.');
          setLoading(false);
        }
      }
    }
    load();
    return () => { active = false; };
  }, [reference]);

  async function handleSimulate(outcome) {
    setBusy(true);
    setError(null);
    try {
      await api.post('/payments/simulate-callback', {
        transaction_reference: reference,
        trans_token: transToken,
        outcome,
      });

      if (outcome === 'success') {
        navigate(`/payment/complete?ref=${encodeURIComponent(reference)}&token=${encodeURIComponent(transToken)}`);
      } else {
        navigate(`/payment/cancelled?ref=${encodeURIComponent(reference)}`);
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="container page" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <Spinner />
        <p className="muted small mt">Connecting to DPO Pay Gateway Simulator...</p>
      </div>
    );
  }

  return (
    <div className="container page" style={{ maxWidth: 640 }}>
      <div className="card" style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        {/* Gateway Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--line)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#090a0b',
          color: '#ffffff',
          borderTopLeftRadius: 'var(--radius)',
          borderTopRightRadius: 'var(--radius)',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{
                background: '#0ea5e9',
                color: '#fff',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.2rem 0.5rem',
                borderRadius: '4px',
                letterSpacing: '0.05em',
              }}>DPO PAY</span>
              <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>Direct Pay Online Gateway</span>
            </div>
            <div style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.15rem' }}>
              Sandbox / Development Environment
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.72rem', opacity: 0.7 }}>256-bit SSL</div>
            <div style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>● SECURE</div>
          </div>
        </div>

        <div className="card-body">
          {error && <Alert tone="danger">{error}</Alert>}

          {/* Transaction Summary Card */}
          <div style={{
            background: 'var(--bg)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--radius-sm)',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
          }}>
            <div className="spread" style={{ alignItems: 'baseline' }}>
              <div>
                <div className="small muted">Merchant</div>
                <div className="strong">Campus Connect Marketplace</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="small muted">Total Amount</div>
                <div style={{
                  fontSize: '1.4rem',
                  fontWeight: 750,
                  color: 'var(--brand-dark)',
                  fontVariantNumeric: 'tabular-nums',
                }}>
                  {order?.currency_code} {Number(order?.amount).toFixed(2)}
                </div>
              </div>
            </div>

            <hr style={{ margin: '0.75rem 0', borderColor: 'var(--line)', opacity: 0.5 }} />

            <div className="small" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
              <div>
                <span className="muted">Item: </span>
                <span className="strong">{order?.listing?.title}</span>
              </div>
              <div>
                <span className="muted">Reference: </span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{reference}</span>
              </div>
            </div>
          </div>

          {/* Payment Method Selector */}
          <h3 style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>Select Payment Method</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '1.5rem' }}>
            {[
              { id: 'card', label: 'Credit / Debit Card', icon: '💳' },
              { id: 'airtel', label: 'Airtel Money', icon: '📱' },
              { id: 'mtn', label: 'MTN Mobile Money', icon: '📲' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                className={`btn ${method === m.id ? 'primary' : 'ghost'}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '0.75rem 0.5rem',
                  fontSize: '0.8rem',
                  borderRadius: 'var(--radius-sm)',
                }}
                onClick={() => setMethod(m.id)}
              >
                <span style={{ fontSize: '1.3rem', marginBottom: '0.2rem' }}>{m.icon}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          <div className="alert ok small" style={{ marginBottom: '1.5rem' }}>
            <strong>Sandbox Mode Active:</strong> Clicking "Complete Payment" triggers DPO's real-time verification and webhook callback to the Campus Connect backend, updating the order and marking the marketplace item as sold.
          </div>

          {/* Simulation Action Buttons */}
          <div className="stack-sm">
            <button
              type="button"
              className="btn primary block"
              disabled={busy}
              style={{ padding: '0.8rem', fontSize: '1rem', fontWeight: 650 }}
              onClick={() => handleSimulate('success')}
            >
              {busy ? <Spinner /> : `Complete Payment (${order?.currency_code} ${Number(order?.amount).toFixed(2)})`}
            </button>

            <button
              type="button"
              className="btn ghost block"
              disabled={busy}
              onClick={() => handleSimulate('cancel')}
            >
              Cancel Transaction
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

