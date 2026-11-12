import { Link } from 'react-router-dom';

export default function Terms() {
  return (
    <div className="container page" style={{ maxWidth: 860, margin: '0 auto', paddingBottom: '4rem' }}>
      <div className="mb" style={{ borderBottom: '1px solid var(--line)', paddingBottom: '1.5rem' }}>
        <div className="badge small mb-sm" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          User Agreement
        </div>
        <h1 style={{ margin: '0.25rem 0 0.5rem', fontSize: '2.2rem', color: 'var(--ink)' }}>Terms & Conditions</h1>
        <p className="muted" style={{ margin: 0, fontSize: '0.95rem' }}>
          Effective: October 2026 · University Student Marketplace & Services Platform
        </p>
      </div>

      <div className="stack" style={{ gap: '1.8rem', lineHeight: 1.65, color: '#334155' }}>
        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>1. Agreement to Terms</h2>
          <p>
            By accessing or using Campus Connect (“the Service”), you agree to be bound by these Terms and Conditions.
            If you do not agree with any part of these terms, you must not access or use the platform.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>2. Eligibility & Student Verification</h2>
          <p>
            Campus Connect is dedicated to university students, academic staff, and approved campus partners. To post listings,
            send messages, and apply for opportunities, users must register with valid credentials. Providing false identity,
            impersonating other students, or uploading forged student ID cards will lead to immediate account termination.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>3. Marketplace Safety & Prohibited Goods</h2>
          <p>
            Users are strictly prohibited from listing, selling, promoting, or requesting any of the following on Campus Connect:
          </p>
          <ul style={{ paddingLeft: '1.25rem', margin: '0.5rem 0' }}>
            <li>Stolen, counterfeit, or illicit items and personal property.</li>
            <li>Weapons, explosives, hazardous chemicals, or fireworks.</li>
            <li>Alcohol, tobacco, prescription drugs, or controlled substances.</li>
            <li>Academic dishonesty materials (e.g. paying someone to sit an exam or complete university assignments).</li>
            <li>Discriminatory, hateful, harassing, or sexually explicit content.</li>
            <li>Pyramid schemes, multi-level marketing, or fraudulent employment solicitations.</li>
          </ul>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>4. Transactions & Peer Meetings</h2>
          <div className="card-soft mb-sm" style={{ padding: '0.85rem 1rem', background: '#fffbeb', borderRadius: '8px', border: '1px solid #fef3c7' }}>
            <strong style={{ color: '#92400e' }}>⚠️ Safety Warning:</strong>
            <p style={{ margin: '0.3rem 0 0', color: '#92400e', fontSize: '0.9rem' }}>
              Campus Connect is a connection platform and <strong>does not process payments or arrange delivery</strong>.
              Always inspect items in person, meet in broad daylight at busy campus landmarks (library, cafeteria, student center),
              and never send upfront deposits to unverified individuals.
            </p>
          </div>
          <p>
            You agree that all exchanges, monetary transactions, lease agreements for accommodation, and tutoring contracts
            are made solely between you and the other party at your own risk.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>5. Job Postings & Student Applications</h2>
          <p>
            Employers and recruiters posting job or internship opportunities must represent legitimate organizations and clearly
            state job conditions, expectations, and compensation. Students applying agree that submitted contact and academic
            details are truthful and accurate.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>6. Content Moderation & Termination</h2>
          <p>
            Campus Connect administrators reserve the right to review, edit, unpublish, or delete any listing, message, review,
            or user account that violates these terms, university student codes of conduct, or applicable laws.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>7. Limitation of Liability</h2>
          <p>
            To the maximum extent permitted by law, Campus Connect, its student creators, university faculty, and affiliates
            shall not be held liable for any direct, indirect, incidental, or consequential damages resulting from transactions,
            lost items, accommodation disputes, or platform downtime.
          </p>
        </section>

        <section style={{ borderTop: '1px solid var(--line)', paddingTop: '1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>8. Questions & Support</h2>
          <p>
            If you encounter suspicious listings or have questions regarding these terms, report the listing directly using the
            <strong> “🚩 Report listing”</strong> button or reach out to <Link to="/" style={{ color: 'var(--primary)' }}>Campus Connect Support</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
