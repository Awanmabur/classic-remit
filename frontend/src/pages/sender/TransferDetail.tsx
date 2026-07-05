import { useCallback, useEffect, useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { Transfer } from "../../types";
import { formatDate, formatLocal, formatMoney } from "../../utils/format";
import { StatusPill } from "../../components/StatusPill";

export function TransferDetail() {
  const { id } = useParams<{ id: string }>();
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    const res = await api.get<{ transfer: Transfer }>(`/transfers/${id}`);
    setTransfer(res.transfer);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="muted">Loading transfer...</p>;
  if (!transfer) return <p className="muted">Transfer not found.</p>;

  return (
    <div>
      <div className="app-topbar">
        <div>
          <h1>{transfer.reference}</h1>
          <div className="mt-8">
            <StatusPill status={transfer.status} />
          </div>
        </div>
        <NavLink className="btn btn-outline" to="/app">
          Back to transfers
        </NavLink>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Transfer summary</h3>
          <div className="summary-box mt-16">
            <div className="summary-line">
              <span>You sent</span>
              <strong>{formatMoney(transfer.sendAmount, transfer.sendCurrency)}</strong>
            </div>
            <div className="summary-line">
              <span>Fee</span>
              <strong>{formatMoney(transfer.totalFee, transfer.sendCurrency)}</strong>
            </div>
            <div className="summary-line">
              <span>Total paid</span>
              <strong>{formatMoney(transfer.totalToPay, transfer.sendCurrency)}</strong>
            </div>
            <div className="summary-line">
              <span>Exchange rate</span>
              <strong>
                1 {transfer.sendCurrency} = {transfer.rate.toLocaleString()} {transfer.receiveCurrency}
              </strong>
            </div>
            <div className="summary-line summary-total">
              <span>Recipient collects</span>
              <strong>{formatLocal(transfer.receiveAmount, transfer.receiveCurrency)}</strong>
            </div>
          </div>

          <div className="mt-16">
            <div className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Recipient</div>
            <p className="mt-8">
              {transfer.recipient?.fullName} · {transfer.recipient?.phone}
              <br />
              {transfer.recipient?.city}
            </p>
          </div>

          {transfer.purpose && (
            <div className="mt-16">
              <div className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Purpose</div>
              <p className="mt-8">{transfer.purpose}</p>
            </div>
          )}

          <div className="mt-16">
            <div className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Created</div>
            <p className="mt-8">{formatDate(transfer.createdAt)}</p>
          </div>
        </div>

        <div className="card">
          <h3>Pickup status</h3>
          {transfer.status === "AWAITING_PAYMENT" || transfer.status === "PAYMENT_PENDING" ? (
            <p className="muted mt-16">Payment has not been confirmed yet. The pickup code will appear here once Pesapal confirms payment.</p>
          ) : transfer.status === "ON_HOLD" ? (
            <div className="mt-16">
              <div className="badge badge-warning">On hold</div>
              <p className="muted mt-8">{transfer.onHoldReason || "This transfer is under compliance review."}</p>
            </div>
          ) : transfer.status === "READY_FOR_PAYOUT" && transfer.pickupCode ? (
            <div className="mt-16">
              <p className="muted">Share this code with your recipient. It was also sent by SMS.</p>
              <div className="pickup-code mt-16">{transfer.pickupCode}</div>
              {transfer.pickupCodeExpiresAt && (
                <p className="form-hint mt-8 text-center">Expires {formatDate(transfer.pickupCodeExpiresAt)}</p>
              )}
              {transfer.agent && (
                <div className="card card-sm mt-16">
                  <strong>{transfer.agent.branchName}</strong>
                  <p className="muted mt-8">
                    {transfer.agent.city}, {transfer.agent.country}
                  </p>
                </div>
              )}
            </div>
          ) : transfer.status === "PAID_OUT" ? (
            <div className="mt-16">
              <div className="badge badge-success">Cash collected</div>
              <p className="muted mt-8">This transfer has been paid out to the recipient.</p>
            </div>
          ) : (
            <p className="muted mt-16">This transfer is {transfer.status.toLowerCase().replace("_", " ")}.</p>
          )}
        </div>
      </div>
    </div>
  );
}
