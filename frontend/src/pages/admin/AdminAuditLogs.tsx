import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { formatDate } from "../../utils/format";

interface AuditLog {
  id: string;
  action: string;
  details: string | null;
  createdAt: string;
  transferId: string | null;
  actor: { fullName: string; email: string; role: string } | null;
}

export function AdminAuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    api.get<{ logs: AuditLog[] }>("/admin/audit-logs").then((res) => setLogs(res.logs));
  }, []);

  return (
    <div>
      <div className="app-topbar">
        <h1>Audit logs</h1>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Actor</th>
              <th>Transfer</th>
              <th>Details</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>
                  <span className="badge">{log.action}</span>
                </td>
                <td>{log.actor ? `${log.actor.fullName} (${log.actor.role})` : "System"}</td>
                <td>{log.transferId ? log.transferId.slice(0, 10) : "—"}</td>
                <td style={{ maxWidth: 280, whiteSpace: "normal" }}>{log.details}</td>
                <td>{formatDate(log.createdAt)}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-state">
                  No audit events yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
