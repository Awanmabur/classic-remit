import { useEffect, useState } from "react";
import { api, ApiError } from "../../api/client";
import { Transfer } from "../../types";
import { formatDate, formatLocal, formatMoney } from "../../utils/format";
import { StatusPill } from "../../components/StatusPill";
import { useToast } from "../../context/ToastContext";

const STATUS_FILTERS = [
  "ALL",
  "AWAITING_PAYMENT",
  "PAYMENT_PENDING",
  "PAID",
  "ON_HOLD",
  "READY_FOR_PAYOUT",
  "PAID_OUT",
  "EXPIRED",
  "REFUNDED",
  "CANCELLED",
  "FAILED",
];

export function AdminTransfers() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [filter, setFilter] = useState("ALL");
  const { showToast } = useToast();

  async function load() {
    const qs = filter === "ALL" ? "" : `?status=${filter}`;
    const res = await api.get<{ transfers: Transfer[] }>(`/admin/transfers${qs}`);
    setTransfers(res.transfers);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function handleRelease(id: string) {
    try {
      await api.post(`/admin/transfers/${id}/release`);
      showToast("Transfer released for payout.");
      load();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : "Could not release transfer");
    }
  }

  async function handleRefund(id: string) {
    try {
      await api.post(`/admin/transfers/${id}/refund`);
      showToast("Transfer marked as refunded.");
      load();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : "Could not refund transfer");
    }
  }

  return (
    <div>
      <div className="app-topbar">
        <h1>Transfers</h1>
      </div>

      <div className="gap-8 mt-16" style={{ marginBottom: 18 }}>
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            className={`btn btn-sm ${filter === s ? "btn-primary" : "btn-outline"}`}
            onClick={() => setFilter(s)}
          >
            {s.split("_").join(" ")}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Sender</th>
              <th>Recipient</th>
              <th>Sent</th>
              <th>Recipient gets</th>
              <th>Status</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {transfers.map((t) => (
              <tr key={t.id}>
                <td>{t.reference}</td>
                <td>{t.sender?.fullName}</td>
                <td>{t.recipient?.fullName}</td>
                <td>{formatMoney(t.sendAmount, t.sendCurrency)}</td>
                <td>{formatLocal(t.receiveAmount, t.receiveCurrency)}</td>
                <td>
                  <StatusPill status={t.status} />
                </td>
                <td>{formatDate(t.createdAt)}</td>
                <td>
                  <div className="gap-8">
                    {(t.status === "ON_HOLD" || t.status === "PAID") && (
                      <button className="btn btn-sm btn-primary" onClick={() => handleRelease(t.id)}>
                        Release
                      </button>
                    )}
                    {!["PAID_OUT", "REFUNDED", "CANCELLED"].includes(t.status) && (
                      <button className="btn btn-sm btn-danger" onClick={() => handleRefund(t.id)}>
                        Refund
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {transfers.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-state">
                  No transfers match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
