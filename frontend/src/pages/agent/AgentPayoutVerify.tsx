import { FormEvent, useEffect, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "../../api/client";
import { Transfer } from "../../types";
import { formatLocal } from "../../utils/format";
import { useToast } from "../../context/ToastContext";

export function AgentPayoutVerify() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [pickupCode, setPickupCode] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientIdNumber, setRecipientIdNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get<{ transfers: Transfer[] }>("/agents/payouts")
      .then((res) => setTransfer(res.transfers.find((t) => t.id === id) || null));
  }, [id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post<{ commissionEarned: number }>(`/agents/payouts/${id}/verify`, {
        pickupCode,
        recipientPhone,
        recipientIdNumber,
      });
      showToast(`Payout confirmed. Commission earned: ${res.commissionEarned.toFixed(2)}`);
      navigate("/agent");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Verification failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!transfer) return <p className="muted">Loading payout...</p>;

  return (
    <div>
      <div className="app-topbar">
        <h1>{transfer.reference}</h1>
        <NavLink className="btn btn-outline" to="/agent">
          Back
        </NavLink>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Transfer to pay out</h3>
          <div className="summary-box mt-16">
            <div className="summary-line">
              <span>Recipient name</span>
              <strong>{transfer.recipient?.fullName}</strong>
            </div>
            <div className="summary-line">
              <span>Recipient phone on file</span>
              <strong>{transfer.recipient?.phone}</strong>
            </div>
            <div className="summary-line summary-total">
              <span>Amount to hand over</span>
              <strong>{formatLocal(transfer.receiveAmount, transfer.receiveCurrency)}</strong>
            </div>
          </div>
          <p className="form-hint mt-16">
            Attempts so far: {transfer.pickupAttempts}. Verify the recipient's ID in person before releasing cash.
          </p>
        </div>

        <form className="card form-grid" onSubmit={handleSubmit}>
          <h3>Verify and confirm payout</h3>
          {error && <div className="form-error">{error}</div>}
          <div className="field">
            <label>Pickup code (from recipient)</label>
            <input className="input" required value={pickupCode} onChange={(e) => setPickupCode(e.target.value)} placeholder="6-digit code" />
          </div>
          <div className="field">
            <label>Recipient phone number (as stated by recipient)</label>
            <input
              className="input"
              required
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              placeholder="+256 700 000 000"
            />
          </div>
          <div className="field">
            <label>Recipient ID number</label>
            <input
              className="input"
              required
              value={recipientIdNumber}
              onChange={(e) => setRecipientIdNumber(e.target.value)}
              placeholder="National ID / Passport number"
            />
          </div>
          <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
            {submitting ? "Verifying..." : "Confirm cash payout"}
          </button>
        </form>
      </div>
    </div>
  );
}
