export function Security() {
  return (
    <div className="container">
      <div className="page-hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> Safety and compliance
        </div>
        <h1>Designed with verification before cash leaves the system.</h1>
        <p>Money transfer requires strong controls, from payment confirmation all the way to pickup.</p>
      </div>

      <section className="section">
        <div className="grid-2" style={{ alignItems: "stretch" }}>
          <div className="card" style={{ background: "var(--primary)", color: "#fff", borderRadius: 32 }}>
            <h2>Payment-first protection</h2>
            <p style={{ color: "rgba(255,255,255,0.78)" }} className="mt-8">
              The platform only creates a payout after the backend confirms the payment status from Pesapal.
            </p>
            <ul className="feature-list mt-16" style={{ color: "rgba(255,255,255,0.86)" }}>
              <li><span className="check" style={{ background: "rgba(255,255,255,0.14)", color: "#fff" }}>✓</span> Pesapal callback and IPN handling</li>
              <li><span className="check" style={{ background: "rgba(255,255,255,0.14)", color: "#fff" }}>✓</span> Server-side status verification</li>
              <li><span className="check" style={{ background: "rgba(255,255,255,0.14)", color: "#fff" }}>✓</span> No payout for pending payments</li>
              <li><span className="check" style={{ background: "rgba(255,255,255,0.14)", color: "#fff" }}>✓</span> Full transaction audit logs</li>
            </ul>
          </div>
          <div className="grid-2">
            <article className="card">
              <div className="icon-box">🪪</div>
              <h3>KYC checks</h3>
              <p className="muted mt-8">Collect sender identity, recipient information, transfer purpose, and risk data when required.</p>
            </article>
            <article className="card">
              <div className="icon-box">🔐</div>
              <h3>Pickup code</h3>
              <p className="muted mt-8">A unique code is generated for each transfer, requiring agent verification before payout.</p>
            </article>
            <article className="card">
              <div className="icon-box">📜</div>
              <h3>Audit trail</h3>
              <p className="muted mt-8">Every admin action, agent action, SMS log, payment event, and refund is tracked.</p>
            </article>
            <article className="card">
              <div className="icon-box">🚦</div>
              <h3>Limits and reviews</h3>
              <p className="muted mt-8">Daily, monthly, and per-transaction limits trigger manual compliance review.</p>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
