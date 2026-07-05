import { TransferCalculator } from "../../components/TransferCalculator";

export function Fees() {
  return (
    <div className="container">
      <div className="page-hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> Transparent pricing
        </div>
        <h1>Simple fee display before payment.</h1>
        <p>
          The sender always sees the transfer fee, exchange rate, total payment amount, and recipient payout
          amount before going to Pesapal checkout.
        </p>
      </div>

      <section className="section">
        <div className="grid-2">
          <div className="card">
            <h2>Fee calculator</h2>
            <p className="muted mt-8">Live quote from the backend fee and exchange rate engine.</p>
            <div className="mt-16">
              <TransferCalculator initialAmount={250} />
            </div>
          </div>

          <div className="card">
            <h2>Pricing model</h2>
            <p className="muted mt-8">The platform earns money without hiding costs from the sender.</p>
            <div className="grid-3 mt-16">
              <div className="card card-sm">
                <span className="badge">Fixed fee</span>
                <div style={{ fontSize: 32, fontWeight: 900, margin: "10px 0 6px" }}>$3.50</div>
                <p className="muted">Base charge per transfer.</p>
              </div>
              <div className="card card-sm">
                <span className="badge">Service</span>
                <div style={{ fontSize: 32, fontWeight: 900, margin: "10px 0 6px" }}>1.5%</div>
                <p className="muted">Percentage on send amount.</p>
              </div>
              <div className="card card-sm">
                <span className="badge">FX margin</span>
                <div style={{ fontSize: 32, fontWeight: 900, margin: "10px 0 6px" }}>Custom</div>
                <p className="muted">Controlled from admin settings.</p>
              </div>
            </div>
            <ul className="feature-list mt-16">
              <li><span className="check">✓</span> Country-specific fees</li>
              <li><span className="check">✓</span> Agent commission controls</li>
              <li><span className="check">✓</span> Rate and margin management</li>
              <li><span className="check">✓</span> Minimum and maximum transfer limits</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
