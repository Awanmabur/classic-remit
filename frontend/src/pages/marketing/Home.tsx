import { NavLink } from "react-router-dom";
import { TransferCalculator } from "../../components/TransferCalculator";

export function Home() {
  return (
    <>
      <div className="container hero" style={{ display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 34, alignItems: "center", padding: "42px 0 28px" }}>
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" /> Fast cash pickup across East Africa
          </div>
          <h1>Send money home with clear fees and trusted agent pickup.</h1>
          <p className="lead">
            ClassicRemit helps people abroad send money to Uganda, Kenya, Tanzania, Rwanda, Burundi, and South
            Sudan. The sender pays online through Pesapal, the app confirms payment, then the recipient receives
            an SMS pickup code.
          </p>
          <div className="gap-8 mt-16">
            <NavLink className="btn btn-primary" to="/fees">
              Calculate transfer
            </NavLink>
            <NavLink className="btn btn-outline" to="/how-it-works">
              See how it works
            </NavLink>
          </div>
          <div className="gap-8 mt-24">
            <span className="badge">✓ Pesapal checkout</span>
            <span className="badge">✓ SMS pickup code</span>
            <span className="badge">✓ Agent verification</span>
          </div>
        </div>

        <aside className="card" style={{ borderRadius: 32 }}>
          <div className="flex-between mt-8" style={{ marginBottom: 18 }}>
            <div>
              <strong>Transfer preview</strong>
              <div className="muted" style={{ fontSize: 13 }}>
                Estimate before the sender pays
              </div>
            </div>
            <span className="badge">Live</span>
          </div>
          <TransferCalculator />
          <div className="mt-16" style={{ display: "grid", gap: 10 }}>
            <div className="muted" style={{ fontSize: 14, fontWeight: 700 }}>① Sender pays through Pesapal</div>
            <div className="muted" style={{ fontSize: 14, fontWeight: 700 }}>② App confirms payment status</div>
            <div className="muted" style={{ fontSize: 14, fontWeight: 700 }}>③ Recipient gets SMS pickup code</div>
          </div>
        </aside>
      </div>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Built for the real remittance workflow.</h2>
              <p>
                Every transfer moves through payment confirmation, compliance checks, SMS notification, agent
                verification, and final cash payout.
              </p>
            </div>
            <NavLink className="btn btn-outline" to="/how-it-works">
              View workflow
            </NavLink>
          </div>

          <div className="grid-3">
            <article className="card">
              <div className="icon-box">💳</div>
              <h3>Pay online</h3>
              <p className="muted mt-8">Senders pay through a Pesapal checkout flow using supported online payment methods.</p>
            </article>
            <article className="card">
              <div className="icon-box">📩</div>
              <h3>Notify recipient</h3>
              <p className="muted mt-8">After payment is confirmed, the app sends a secure pickup code by SMS.</p>
            </article>
            <article className="card">
              <div className="icon-box">🏪</div>
              <h3>Collect from agent</h3>
              <p className="muted mt-8">The recipient visits an assigned agent, verifies ID and code, then receives cash.</p>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
