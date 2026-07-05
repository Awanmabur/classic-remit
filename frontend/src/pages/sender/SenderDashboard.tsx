import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { api } from "../../api/client";
import { Transfer } from "../../types";
import { formatDate, formatLocal, formatMoney } from "../../utils/format";
import { StatusPill } from "../../components/StatusPill";

export function SenderDashboard() {
  const [transfers, setTransfers] = useState<Transfer[] | null>(null);

  useEffect(() => {
    api.get<{ transfers: Transfer[] }>("/transfers").then((res) => setTransfers(res.transfers));
  }, []);

  const totalSent = transfers?.reduce((sum, t) => sum + t.sendAmount, 0) || 0;
  const activeCount = transfers?.filter((t) => !["PAID_OUT", "CANCELLED", "REFUNDED", "EXPIRED", "FAILED"].includes(t.status)).length || 0;

  return (
    <div>
      <div className="app-topbar">
        <h1>Your transfers</h1>
        <NavLink className="btn btn-primary" to="/app/send">
          + New transfer
        </NavLink>
      </div>

      <div className="grid-3 mt-16" style={{ marginBottom: 24 }}>
        <div className="stat-tile">
          <div className="stat-label">Total transfers</div>
          <div className="stat-value">{transfers?.length ?? "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">In progress</div>
          <div className="stat-value">{activeCount}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Total sent</div>
          <div className="stat-value">{formatMoney(totalSent, "USD")}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Recipient</th>
              <th>Sent</th>
              <th>Recipient gets</th>
              <th>Status</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {transfers?.map((t) => (
              <tr key={t.id}>
                <td>{t.reference}</td>
                <td>{t.recipient?.fullName}</td>
                <td>{formatMoney(t.sendAmount, t.sendCurrency)}</td>
                <td>{formatLocal(t.receiveAmount, t.receiveCurrency)}</td>
                <td>
                  <StatusPill status={t.status} />
                </td>
                <td>{formatDate(t.createdAt)}</td>
                <td>
                  <NavLink className="btn btn-outline btn-sm" to={`/app/transfer/${t.id}`}>
                    View
                  </NavLink>
                </td>
              </tr>
            ))}
            {transfers && transfers.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-state">
                  No transfers yet. Start your first transfer.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
