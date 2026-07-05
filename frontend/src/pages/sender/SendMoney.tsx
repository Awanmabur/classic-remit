import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiError } from "../../api/client";
import { Quote, Recipient } from "../../types";
import { formatLocal, formatMoney } from "../../utils/format";
import { useToast } from "../../context/ToastContext";

const SEND_CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AED"];
const RECEIVE_COUNTRIES = [
  { code: "UG", currency: "UGX", label: "Uganda — UGX" },
  { code: "KE", currency: "KES", label: "Kenya — KES" },
  { code: "TZ", currency: "TZS", label: "Tanzania — TZS" },
  { code: "RW", currency: "RWF", label: "Rwanda — RWF" },
  { code: "BI", currency: "BIF", label: "Burundi — BIF" },
  { code: "SS", currency: "SSP", label: "South Sudan — SSP" },
];

const PURPOSES = ["Family support", "School fees", "Medical", "Rent", "Business", "Other"];

export function SendMoney() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState(0);
  const [amount, setAmount] = useState(Number(params.get("amount")) || 250);
  const [sendCurrency, setSendCurrency] = useState(params.get("sendCurrency") || "USD");
  const [receiveCountryCode, setReceiveCountryCode] = useState(params.get("receiveCountry") || "UG");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>("new");
  const [recipient, setRecipient] = useState({ fullName: "", phone: "", city: "", relationship: "" });
  const [purpose, setPurpose] = useState(PURPOSES[0]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const receiveCountry = RECEIVE_COUNTRIES.find((c) => c.code === receiveCountryCode) || RECEIVE_COUNTRIES[0];

  useEffect(() => {
    api.get<{ recipients: Recipient[] }>("/transfers/recipients").then((res) => setRecipients(res.recipients));
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!amount || amount <= 0) return;
      try {
        setQuoteError(null);
        const qs = new URLSearchParams({
          sendAmount: String(amount),
          sendCurrency,
          receiveCurrency: receiveCountry.currency,
          receiveCountryCode: receiveCountry.code,
        });
        const res = await api.get<{ quote: Quote }>(`/transfers/quote?${qs.toString()}`);
        setQuote(res.quote);
      } catch (e) {
        setQuote(null);
        setQuoteError(e instanceof ApiError ? e.message : "Could not load quote");
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [amount, sendCurrency, receiveCountry]);

  useEffect(() => {
    if (selectedRecipientId !== "new") {
      const existing = recipients.find((r) => r.id === selectedRecipientId);
      if (existing) {
        setRecipient({
          fullName: existing.fullName,
          phone: existing.phone,
          city: existing.city,
          relationship: existing.relationship || "",
        });
      }
    }
  }, [selectedRecipientId, recipients]);

  async function handleCreateAndPay() {
    setSubmitting(true);
    setError(null);
    try {
      const createRes = await api.post<{ transfer: { id: string } }>("/transfers", {
        sendAmount: amount,
        sendCurrency,
        receiveCurrency: receiveCountry.currency,
        receiveCountryCode: receiveCountry.code,
        purpose,
        recipient:
          selectedRecipientId === "new"
            ? recipient
            : { id: selectedRecipientId, fullName: recipient.fullName, phone: recipient.phone, city: recipient.city },
      });

      const transferId = createRes.transfer.id;
      const payRes = await api.post<{ redirectUrl: string; mode: string }>(`/transfers/${transferId}/pay`);
      showToast("Transfer created. Redirecting to checkout...");
      if (payRes.mode === "mock") {
        navigate(`/transfer/mock-checkout?transferId=${transferId}`);
      } else {
        window.location.href = payRes.redirectUrl;
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not start transfer");
    } finally {
      setSubmitting(false);
    }
  }

  const canContinueStep0 = amount > 0 && !quoteError && quote !== null;
  const canContinueStep1 = recipient.fullName.length > 1 && recipient.phone.length > 5 && recipient.city.length > 0;

  return (
    <div>
      <div className="app-topbar">
        <h1>Send money</h1>
      </div>

      <div className="steps-row">
        {["Amount", "Recipient", "Review & Pay"].map((label, idx) => (
          <span key={label} className={`step-chip${step === idx ? " active" : step > idx ? " done" : ""}`}>
            {step > idx ? "✓" : idx + 1} {label}
          </span>
        ))}
      </div>

      {step === 0 && (
        <div className="card" style={{ maxWidth: 560 }}>
          <h3>How much are you sending?</h3>
          <div className="form-grid mt-16">
            <div className="field">
              <label>You send</label>
              <div className="input-row">
                <input className="input" type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
                <select className="select" value={sendCurrency} onChange={(e) => setSendCurrency(e.target.value)}>
                  {SEND_CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label>Recipient receives in</label>
              <select className="select" value={receiveCountryCode} onChange={(e) => setReceiveCountryCode(e.target.value)}>
                {RECEIVE_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Purpose of transfer</label>
              <select className="select" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                {PURPOSES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>

            {quoteError && <div className="form-error">{quoteError}</div>}

            {quote && (
              <div className="summary-box">
                <div className="summary-line">
                  <span>Transfer fee</span>
                  <strong>{formatMoney(quote.totalFee, sendCurrency)}</strong>
                </div>
                <div className="summary-line">
                  <span>Exchange rate</span>
                  <strong>
                    1 {sendCurrency} = {quote.appliedRate.toLocaleString()} {receiveCountry.currency}
                  </strong>
                </div>
                <div className="summary-line">
                  <span>Total to pay</span>
                  <strong>{formatMoney(quote.totalToPay, sendCurrency)}</strong>
                </div>
                <div className="summary-line summary-total">
                  <span>Recipient gets</span>
                  <strong>{formatLocal(quote.receiveAmount, receiveCountry.currency)}</strong>
                </div>
              </div>
            )}

            <button className="btn btn-primary btn-block" disabled={!canContinueStep0} onClick={() => setStep(1)}>
              Continue
            </button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="card" style={{ maxWidth: 560 }}>
          <h3>Who are you sending to?</h3>
          <div className="form-grid mt-16">
            {recipients.length > 0 && (
              <div className="field">
                <label>Saved recipients</label>
                <select className="select" value={selectedRecipientId} onChange={(e) => setSelectedRecipientId(e.target.value)}>
                  <option value="new">+ New recipient</option>
                  {recipients.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fullName} — {r.city}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="field">
              <label>Recipient full name</label>
              <input
                className="input"
                value={recipient.fullName}
                onChange={(e) => setRecipient({ ...recipient, fullName: e.target.value })}
                placeholder="As shown on their ID"
              />
            </div>
            <div className="field">
              <label>Recipient phone number</label>
              <input
                className="input"
                value={recipient.phone}
                onChange={(e) => setRecipient({ ...recipient, phone: e.target.value })}
                placeholder="+256 700 000 000"
              />
            </div>
            <div className="field">
              <label>City</label>
              <input
                className="input"
                value={recipient.city}
                onChange={(e) => setRecipient({ ...recipient, city: e.target.value })}
                placeholder="Kampala"
              />
            </div>
            <div className="field">
              <label>Relationship (optional)</label>
              <input
                className="input"
                value={recipient.relationship}
                onChange={(e) => setRecipient({ ...recipient, relationship: e.target.value })}
                placeholder="Sister, parent, friend..."
              />
            </div>
            <div className="gap-8">
              <button className="btn btn-outline" onClick={() => setStep(0)}>
                Back
              </button>
              <button className="btn btn-primary" disabled={!canContinueStep1} onClick={() => setStep(2)}>
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 2 && quote && (
        <div className="card" style={{ maxWidth: 560 }}>
          <h3>Review your transfer</h3>
          <div className="summary-box mt-16">
            <div className="summary-line">
              <span>Recipient</span>
              <strong>{recipient.fullName}</strong>
            </div>
            <div className="summary-line">
              <span>Phone</span>
              <strong>{recipient.phone}</strong>
            </div>
            <div className="summary-line">
              <span>City</span>
              <strong>
                {recipient.city}, {receiveCountry.label}
              </strong>
            </div>
            <div className="summary-line">
              <span>Purpose</span>
              <strong>{purpose}</strong>
            </div>
            <div className="summary-line">
              <span>Transfer fee</span>
              <strong>{formatMoney(quote.totalFee, sendCurrency)}</strong>
            </div>
            <div className="summary-line">
              <span>Exchange rate</span>
              <strong>
                1 {sendCurrency} = {quote.appliedRate.toLocaleString()} {receiveCountry.currency}
              </strong>
            </div>
            <div className="summary-line summary-total">
              <span>Total to pay</span>
              <strong>{formatMoney(quote.totalToPay, sendCurrency)}</strong>
            </div>
            <div className="summary-line">
              <span>Recipient collects</span>
              <strong>{formatLocal(quote.receiveAmount, receiveCountry.currency)}</strong>
            </div>
          </div>

          {error && <div className="form-error mt-16">{error}</div>}

          <div className="gap-8 mt-16">
            <button className="btn btn-outline" onClick={() => setStep(1)} disabled={submitting}>
              Back
            </button>
            <button className="btn btn-primary" onClick={handleCreateAndPay} disabled={submitting}>
              {submitting ? "Creating transfer..." : "Pay with Pesapal"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
