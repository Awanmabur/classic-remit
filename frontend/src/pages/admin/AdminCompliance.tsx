import { useEffect, useState } from "react";
import { api, ApiError } from "../../api/client";
import { formatDate, formatMoney } from "../../utils/format";
import { useToast } from "../../context/ToastContext";

interface ComplianceFlag {
  id: string;
  reason: string;
  status: string;
  createdAt: string;
  transfer: {
    reference: string;
    sendAmount: number;
    sendCurrency: string;
    sender: { fullName: string; email: string };
    recipient: { fullName: string; city: string };
  };
}

export function AdminCompliance() {
  const [flags, setFlags] = useState<ComplianceFlag[]>([]);
  const { showToast } = useToast();

  async function load() {
    const res = await api.get<{ flags: ComplianceFlag[] }>("/admin/compliance?status=PENDING");
    setFlags(res.flags);
  }

  useEffect(() => {
    load();
  }, []);

  async function resolve(id: string, decision: "APPROVE" | "REJECT") {
    try {
      await api.post(`/admin/compliance/${id}/resolve`, { decision });
      showToast(decision === "APPROVE" ? "Transfer approved and released." : "Transfer rejected.");
      load();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : "Could not resolve review");
    }
  }

  return (
    <div>
      <div className="app-topbar">
        <h1>Compliance queue</h1>
      </div>

      <div style={{ display: "grid", gap: 14 }} className="mt-16">
        {flags.map((flag) => (
          <div className="card" key={flag.id}>
            <div className="flex-between">
              <div>
                <strong>{flag.transfer.reference}</strong>
                <p className="muted mt-8">{flag.reason}</p>
              </div>
              <span className="badge badge-warning">{formatDate(flag.createdAt)}</span>
            </div>
            <div className="grid-2 mt-16">
              <div>
                <div className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Sender</div>
                <p className="mt-8">
                  {flag.transfer.sender.fullName} · {flag.transfer.sender.email}
                </p>
              </div>
              <div>
                <div className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Recipient</div>
                <p className="mt-8">
                  {flag.transfer.recipient.fullName} · {flag.transfer.recipient.city}
                </p>
              </div>
            </div>
            <p className="mt-16">
              Amount: <strong>{formatMoney(flag.transfer.sendAmount, flag.transfer.sendCurrency)}</strong>
            </p>
            <div className="gap-8 mt-16">
              <button className="btn btn-primary btn-sm" onClick={() => resolve(flag.id, "APPROVE")}>
                Approve & release
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => resolve(flag.id, "REJECT")}>
                Reject
              </button>
            </div>
          </div>
        ))}
        {flags.length === 0 && (
          <div className="card empty-state">No pending compliance reviews.</div>
        )}
      </div>
    </div>
  );
}
