import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { formatMoney } from "../../utils/format";
import { StatusPill } from "../../components/StatusPill";

interface Overview {
  totalTransfers: number;
  statusCounts: { status: string; count: number }[];
  totalFeeRevenue: number;
  pendingComplianceReviews: number;
  activeAgents: number;
}

export function AdminOverview() {
  const [overview, setOverview] = useState<Overview | null>(null);

  useEffect(() => {
    api.get<Overview>("/admin/overview").then(setOverview);
  }, []);

  return (
    <div>
      <div className="app-topbar">
        <h1>Overview</h1>
      </div>

      <div className="grid-4 mt-16" style={{ marginBottom: 24 }}>
        <div className="stat-tile">
          <div className="stat-label">Total transfers</div>
          <div className="stat-value">{overview?.totalTransfers ?? "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Fee revenue</div>
          <div className="stat-value">{overview ? formatMoney(overview.totalFeeRevenue, "USD") : "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Pending compliance</div>
          <div className="stat-value">{overview?.pendingComplianceReviews ?? "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Active agents</div>
          <div className="stat-value">{overview?.activeAgents ?? "—"}</div>
        </div>
      </div>

      <div className="card">
        <h3>Transfers by status</h3>
        <div className="gap-8 mt-16">
          {overview?.statusCounts.map((s) => (
            <div key={s.status} className="badge">
              <StatusPill status={s.status} /> &nbsp;{s.count}
            </div>
          ))}
          {overview && overview.statusCounts.length === 0 && <p className="muted">No transfers yet.</p>}
        </div>
      </div>
    </div>
  );
}
