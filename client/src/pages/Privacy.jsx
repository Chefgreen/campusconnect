import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  return (
    <div className="container page" style={{ maxWidth: 860, margin: '0 auto', paddingBottom: '4rem' }}>
      <div className="mb" style={{ borderBottom: '1px solid var(--line)', paddingBottom: '1.5rem' }}>
        <div className="badge small mb-sm" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Compliance & Safety
        </div>
        <h1 style={{ margin: '0.25rem 0 0.5rem', fontSize: '2.2rem', color: 'var(--ink)' }}>Privacy Policy</h1>
        <p className="muted" style={{ margin: 0, fontSize: '0.95rem' }}>
          Last updated: October 2026 · Campus Connect University Student Platform
        </p>
      </div>

      <div className="stack" style={{ gap: '1.8rem', lineHeight: 1.65, color: '#334155' }}>
        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>1. Introduction</h2>
          <p>
            Campus Connect (“we”, “our”, or “us”) provides a verified campus marketplace, student accommodation finder,
            peer tutoring, and student employment directory. We are committed to protecting the privacy, safety, and
            personal data of every university student, faculty member, and campus organization using our services.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>2. Information We Collect</h2>
          <p>We collect only the information necessary to provide a trustworthy, verified peer-to-peer campus environment:</p>
          <ul style={{ paddingLeft: '1.25rem', margin: '0.5rem 0' }}>
            <li><strong>Account & Verification Data:</strong> Full name, university email address (e.g. <code>@student.unilus.ac.zm</code>), degree programme, year of study, phone number (optional), and verification documents submitted for staff review.</li>
            <li><strong>Listing & Service Content:</strong> Text descriptions, photographs, price details, and locations of items, rooms, tutoring services, and job postings.</li>
            <li><strong>Job Application Details:</strong> Information submitted during opportunity applications, including contact details, academic standing, work availability, skills, portfolio links, and attached CV/resume links.</li>
            <li><strong>Direct Communications:</strong> Internal messages between buyers and sellers, notifications, and moderation reports.</li>
            <li><strong>Technical & Session Data:</strong> Authentication tokens (JWT stored in browser storage), essential session state, and diagnostic telemetry.</li>
          </ul>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>3. How We Use Your Information</h2>
          <p>Your information is used strictly to facilitate legitimate campus interactions:</p>
          <ul style={{ paddingLeft: '1.25rem', margin: '0.5rem 0' }}>
            <li>Verifying student identity to maintain a safe campus-only ecosystem.</li>
            <li>Enabling peer messaging without publicly publishing phone numbers or private emails unless voluntarily shared.</li>
            <li>Relaying job applications directly to the prospective campus employer.</li>
            <li>Preventing fraud, spam, counterfeit listings, and abusive behavior through administrative audits.</li>
          </ul>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>4. Data Protection & Secrets</h2>
          <p>
            We implement industry-standard encryption in transit (HTTPS/TLS) and secure database access controls. Passwords are
            one-way cryptographically hashed using salted <code>bcrypt</code> algorithms and cannot be read by administrators.
            Authentication uses stateless signed JSON Web Tokens (JWT). We never sell your personal data or provide it to third-party
            advertising networks.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>5. Cookies & Local Storage</h2>
          <p>
            Campus Connect uses standard browser storage and minimal cookies strictly for:
          </p>
          <ul style={{ paddingLeft: '1.25rem', margin: '0.5rem 0' }}>
            <li><strong>Essential Authentication:</strong> Maintaining your logged-in session securely.</li>
            <li><strong>Preferences:</strong> Remembering your saved search filters, view modes, and cookie consent choices.</li>
          </ul>
          <p>You can clear or block cookies at any time via your browser settings, though doing so may log you out.</p>
        </section>

        <section>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>6. Your Rights</h2>
          <p>
            As a student and registered user, you have full ownership over your content. You have the right to:
          </p>
          <ul style={{ paddingLeft: '1.25rem', margin: '0.5rem 0' }}>
            <li>Edit or delete any active listing at any time from your Dashboard.</li>
            <li>Update your profile information and contact details via <Link to="/settings" style={{ color: 'var(--primary)', fontWeight: 500 }}>Settings</Link>.</li>
            <li>Withdraw submitted job applications.</li>
            <li>Request full account and data erasure by contacting the platform administrators.</li>
          </ul>
        </section>

        <section style={{ borderTop: '1px solid var(--line)', paddingTop: '1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--ink)', marginBottom: '0.6rem' }}>7. Contact & Inquiries</h2>
          <p>
            For questions regarding this Privacy Policy, student verification protocols, or data protection, please reach out to:
          </p>
          <div className="card-soft" style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid var(--line)' }}>
            <strong>Campus Connect Privacy & Administration Desk</strong><br />
            University of Lusaka · School of Information Technology<br />
            Email: <a href="mailto:privacy@campusconnect.local" style={{ color: 'var(--primary)' }}>privacy@campusconnect.local</a>
          </div>
        </section>
      </div>
    </div>
  );
}
