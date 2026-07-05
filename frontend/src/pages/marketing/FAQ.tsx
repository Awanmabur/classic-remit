import { useState } from "react";

const FAQS = [
  {
    q: "When does the recipient get the SMS?",
    a: "The SMS is sent after the app confirms the payment status from Pesapal and the transfer is ready for payout.",
  },
  {
    q: "Can an agent pay without checking the app?",
    a: "No. The agent must verify the pickup code, recipient ID, phone number, and transaction status inside the agent portal.",
  },
  {
    q: "What does the recipient need for pickup?",
    a: "The recipient needs the pickup code, phone number used on the transfer, and a valid ID document where required.",
  },
  {
    q: "What happens if payment is pending?",
    a: "The transfer remains on hold. The payout code is not activated until the payment is confirmed as completed.",
  },
  {
    q: "Which countries are supported?",
    a: "The initial launch covers Uganda, Kenya, Tanzania, Rwanda, Burundi, and South Sudan. Countries can be enabled or disabled from the admin dashboard.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="container">
      <div className="page-hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> Help center
        </div>
        <h1>Answers for senders and recipients.</h1>
        <p>Common questions about payments, SMS, and pickup.</p>
      </div>

      <section className="section" style={{ display: "grid", gap: 12 }}>
        {FAQS.map((item, idx) => (
          <div className="card" key={item.q} style={{ padding: 0, overflow: "hidden" }}>
            <button
              onClick={() => setOpen(open === idx ? null : idx)}
              style={{
                width: "100%",
                border: 0,
                background: "transparent",
                textAlign: "left",
                padding: "18px 20px",
                fontWeight: 900,
                display: "flex",
                justifyContent: "space-between",
                gap: 16,
                cursor: "pointer",
              }}
            >
              {item.q}
              <span>{open === idx ? "−" : "+"}</span>
            </button>
            {open === idx && <div className="muted" style={{ padding: "0 20px 18px" }}>{item.a}</div>}
          </div>
        ))}
      </section>
    </div>
  );
}
