import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { Quote } from "../types";
import { formatLocal, formatMoney } from "../utils/format";

const SEND_CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AED"];
const RECEIVE_COUNTRIES = [
  { code: "UG", currency: "UGX", label: "Uganda — UGX" },
  { code: "KE", currency: "KES", label: "Kenya — KES" },
  { code: "TZ", currency: "TZS", label: "Tanzania — TZS" },
  { code: "RW", currency: "RWF", label: "Rwanda — RWF" },
  { code: "BI", currency: "BIF", label: "Burundi — BIF" },
  { code: "SS", currency: "SSP", label: "South Sudan — SSP" },
];

export function TransferCalculator({ initialAmount = 250 }: { initialAmount?: number }) {
  const [amount, setAmount] = useState(initialAmount);
  const [sendCurrency, setSendCurrency] = useState("USD");
  const [receiveCountryIdx, setReceiveCountryIdx] = useState(0);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const receiveCountry = RECEIVE_COUNTRIES[receiveCountryIdx];

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!amount || amount <= 0) return;
      try {
        setError(null);
        const params = new URLSearchParams({
          sendAmount: String(amount),
          sendCurrency,
          receiveCurrency: receiveCountry.currency,
          receiveCountryCode: receiveCountry.code,
        });
        const res = await api.get<{ quote: Quote }>(`/transfers/quote?${params.toString()}`);
        setQuote(res.quote);
      } catch (e) {
        setQuote(null);
        setError(e instanceof Error ? e.message : "Could not load quote");
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [amount, sendCurrency, receiveCountry]);

  function handleStart() {
    if (!user) {
      navigate("/register");
      return;
    }
    navigate(
      `/app/send?amount=${amount}&sendCurrency=${sendCurrency}&receiveCountry=${receiveCountry.code}&receiveCurrency=${receiveCountry.currency}`,
    );
  }

  return (
    <div className="form-grid">
      <div className="field">
        <label>You send</label>
        <div className="input-row">
          <input
            className="input"
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
          />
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
        <select
          className="select"
          value={receiveCountryIdx}
          onChange={(e) => setReceiveCountryIdx(Number(e.target.value))}
        >
          {RECEIVE_COUNTRIES.map((c, idx) => (
            <option key={c.code} value={idx}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="summary-box">
        <div className="summary-line">
          <span>Transfer fee</span>
          <strong>{quote ? formatMoney(quote.totalFee, sendCurrency) : "—"}</strong>
        </div>
        <div className="summary-line">
          <span>Exchange rate</span>
          <strong>{quote ? `1 ${sendCurrency} = ${quote.appliedRate.toLocaleString()} ${receiveCountry.currency}` : "—"}</strong>
        </div>
        <div className="summary-line">
          <span>Total to pay</span>
          <strong>{quote ? formatMoney(quote.totalToPay, sendCurrency) : "—"}</strong>
        </div>
        <div className="summary-line summary-total">
          <span>Recipient gets</span>
          <strong>{quote ? formatLocal(quote.receiveAmount, receiveCountry.currency) : "—"}</strong>
        </div>
      </div>

      <button className="btn btn-primary btn-block" onClick={handleStart}>
        {user ? "Start transfer" : "Create account to send"}
      </button>
    </div>
  );
}
