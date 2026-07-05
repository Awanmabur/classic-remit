import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { api } from "../../api/client";
import { Transfer } from "../../types";
import { formatDate, formatLocal } from "../../utils/format";
import { StatusPill } from "../../components/StatusPill";

interface FloatInfo {
  floatBalance: number;
  commissionFixed: number;
  commissionPercent: number;
  totalPayoutsCompleted: number;
}

export function AgentDashboard() {
  const [transfers, setTransfers] = useState<Transfer[] | null>(null);
  const [floatInfo, setFloatInfo] = useState<FloatInfo | null>(null);

  useEffect(() => {
    api.get<{ transfers: Transfer[] }>("/agents/payouts").then((res) => setTransfers(res.transfers));
    api.get<FloatInfo>("/agents/float").then(setFloatInfo);
  }, []);

  const pending = transfers?.filter((t) => t.status === "READY_FOR_PAYOUT") || [];
  const completed = transfers?.filter((t) => t.status === "PAID_OUT") || [];

  return (
    <div>
      <div className="app-topbar">
        <h1>Agent portal</h1>
      </div>

      <div className="grid-3 mt-16" style={{ marginBottom: 24 }}>
        <div className="stat-tile">
          <div className="stat-label">Float balance</div>
          <div className="stat-value">{floatInfo ? formatLocal(floatInfo.floatBalance, "") : "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Pending payouts</div>
          <div className="stat-value">{pending.length}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Completed payouts</div>
          <div className="stat-value">{floatInfo?.totalPayoutsCompleted ?? completed.length}</div>
        </div>
      </div>

      <h3>Awaiting pickup</h3>
      <div className="table-wrap mt-16">
        <table className="data-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Recipient</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {pending.map((t) => (
              <tr key={t.id}>
                <td>{t.reference}</td>
                <td>{t.recipient?.fullName}</td>
                <td>{formatLocal(t.receiveAmount, t.receiveCurrency)}</td>
                <td>
                  <StatusPill status={t.status} />
                </td>
                <td>{formatDate(t.createdAt)}</td>
                <td>
                  <NavLink className="btn btn-primary btn-sm" to={`/agent/payout/${t.id}`}>
                    Verify & pay
                  </NavLink>
                </td>
              </tr>
            ))}
            {transfers && pending.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-state">
                  No payouts waiting right now.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h3 className="mt-24">Recently completed</h3>
      <div className="table-wrap mt-16">
        <table className="data-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Recipient</th>
              <th>Amount paid</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {completed.slice(0, 10).map((t) => (
              <tr key={t.id}>
                <td>{t.reference}</td>
                <td>{t.recipient?.fullName}</td>
                <td>{formatLocal(t.receiveAmount, t.receiveCurrency)}</td>
                <td>
                  <StatusPill status={t.status} />
                </td>
              </tr>
            ))}
            {completed.length === 0 && (
              <tr>
                <td colSpan={4} className="empty-state">
                  No completed payouts yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
