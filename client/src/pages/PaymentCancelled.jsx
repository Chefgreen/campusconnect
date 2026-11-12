import { Link, useSearchParams } from 'react-router-dom';

export default function PaymentCancelled() {
  const [params] = useSearchParams();
  const ref = params.get('ref') || '';

  return (
    <div className="container page" style={{ maxWidth: 560, textAlign: 'center' }}>
      <div className="card">
        <div className="card-body" style={{ padding: '3rem 1.5rem' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: 'var(--danger-soft)',
            color: 'var(--danger)',
            fontSize: '1.75rem',
            marginBottom: '1rem',
          }}>
            ✕
          </div>
          <h1>Payment Cancelled</h1>
          <p className="muted small">
            The transaction was cancelled or could not be completed on the DPO Group gateway. No funds were debited from your account.
          </p>

          {ref && (
            <p className="small muted" style={{ fontFamily: 'var(--font-mono)' }}>
              Reference: {ref}
            </p>
          )}

          <div className="mt-2" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <Link to="/browse/marketplace" className="btn primary">
              Return to Marketplace
            </Link>
            <Link to="/dashboard" className="btn ghost">
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

