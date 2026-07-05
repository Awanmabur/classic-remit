import { FormEvent, useState } from "react";
import { useToast } from "../../context/ToastContext";

export function Contact() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: "", email: "", topic: "Transfer support", message: "" });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    showToast("Message received. Our support team will reach out by email.");
    setForm({ name: "", email: "", topic: "Transfer support", message: "" });
  }

  return (
    <div className="container">
      <div className="page-hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> Contact support
        </div>
        <h1>Get help with sending, pickup, agents, or business onboarding.</h1>
        <p>This page can route to support, agent applications, compliance questions, and partnerships.</p>
      </div>

      <section className="section">
        <div className="contact-layout" style={{ display: "grid", gridTemplateColumns: "0.85fr 1.15fr", gap: 18 }}>
          <div className="card">
            <h2>Contact details</h2>
            <ul className="feature-list mt-16">
              <li><span className="check">✓</span> Email: support@classicremit.example</li>
              <li><span className="check">✓</span> Phone: +256 700 000 000</li>
              <li><span className="check">✓</span> Hours: Monday to Saturday</li>
              <li><span className="check">✓</span> Support for senders, recipients, and agents</li>
            </ul>
          </div>

          <form className="card form-grid" onSubmit={handleSubmit}>
            <h2>Send message</h2>
            <div className="grid-2">
              <div className="field">
                <label>Full name</label>
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                />
              </div>
              <div className="field">
                <label>Email</label>
                <input
                  className="input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                />
              </div>
            </div>
            <div className="field">
              <label>Topic</label>
              <select className="select" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
                <option>Transfer support</option>
                <option>Recipient pickup</option>
                <option>Become an agent</option>
                <option>Business partnership</option>
                <option>Compliance question</option>
              </select>
            </div>
            <div className="field">
              <label>Message</label>
              <textarea
                className="textarea"
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Write your message..."
              />
            </div>
            <button className="btn btn-primary" type="submit">
              Send message
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
