const STEPS = [
  {
    title: "Sender enters transfer details",
    body: "The sender chooses receiving country, amount, recipient name, recipient phone number, city, pickup method, and purpose of transfer.",
  },
  {
    title: "App calculates fee and exchange rate",
    body: "The sender sees the total amount to pay, transfer fee, estimated exchange rate, and exact amount the recipient should collect.",
  },
  {
    title: "Sender pays through Pesapal",
    body: "The app creates a payment request, sends the sender to checkout, and waits for callback/IPN plus final transaction status confirmation.",
  },
  {
    title: "System confirms payment",
    body: "The backend verifies the Pesapal status before releasing the payout. Pending or failed payments do not trigger cash pickup.",
  },
  {
    title: "Recipient receives SMS",
    body: "The recipient gets amount, pickup code, agent location, expiry time, and support contact.",
  },
  {
    title: "Agent verifies and pays out",
    body: "The agent checks the pickup code, recipient phone number, recipient ID, transaction status, and float before giving cash.",
  },
];

export function HowItWorks() {
  return (
    <div className="container">
      <div className="page-hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> Final money transfer workflow
        </div>
        <h1>From sender payment to recipient cash pickup.</h1>
        <p>This is the full customer-facing flow, matching exactly what the backend enforces.</p>
      </div>

      <section className="section" style={{ display: "grid", gap: 14 }}>
        {STEPS.map((step, idx) => (
          <div key={step.title} className="card" style={{ display: "grid", gridTemplateColumns: "46px 1fr", gap: 14, alignItems: "start" }}>
            <span
              style={{
                width: 46,
                height: 46,
                borderRadius: 16,
                background: "var(--primary)",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                fontWeight: 900,
              }}
            >
              {idx + 1}
            </span>
            <div>
              <h3>{step.title}</h3>
              <p className="muted mt-8">{step.body}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
