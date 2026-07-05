import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { formatMoney } from "../../utils/format";
import { StatusPill } from "../../components/StatusPill";

interface Summary {
  volumeByCountry: { currency: string; count: number; totalReceiveAmount: number }[];
  countByStatus: { status: string; count: number }[];
  totalFeeRevenue: number;
  totalSendVolume: number;
  totalAgentCommission: number;
  netRevenue: number;
}

export function AdminReports() {
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    api.get<Summary>("/admin/reports/summary").then(setSummary);
  }, []);

  return (
    <div>
      <div className="app-topbar">
        <h1>Reports & reconciliation</h1>
      </div>

      <div className="grid-4 mt-16" style={{ marginBottom: 24 }}>
        <div className="stat-tile">
          <div className="stat-label">Send volume</div>
          <div className="stat-value">{summary ? formatMoney(summary.totalSendVolume, "USD") : "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Fee revenue</div>
          <div className="stat-value">{summary ? formatMoney(summary.totalFeeRevenue, "USD") : "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Agent commission</div>
          <div className="stat-value">{summary ? summary.totalAgentCommission.toFixed(2) : "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Net revenue</div>
          <div className="stat-value">{summary ? summary.netRevenue.toFixed(2) : "—"}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Volume by receiving currency</h3>
          <div className="table-wrap mt-16">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Currency</th>
                  <th>Transfers</th>
                  <th>Total received</th>
                </tr>
              </thead>
              <tbody>
                {summary?.volumeByCountry.map((v) => (
                  <tr key={v.currency}>
                    <td>{v.currency}</td>
                    <td>{v.count}</td>
                    <td>{v.totalReceiveAmount.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3>Transfers by status</h3>
          <div className="gap-8 mt-16">
            {summary?.countByStatus.map((s) => (
              <div key={s.status} className="badge">
                <StatusPill status={s.status} /> &nbsp;{s.count}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
