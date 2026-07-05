import { FormEvent, useEffect, useState } from "react";
import { api, ApiError } from "../../api/client";
import { Agent } from "../../types";
import { useToast } from "../../context/ToastContext";

const emptyForm = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  branchName: "",
  country: "UG",
  city: "",
  hours: "8:00 AM - 6:00 PM",
  floatBalance: 1000000,
  commissionFixed: 0.5,
  commissionPercent: 0.3,
};

export function AdminAgents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  async function load() {
    const res = await api.get<{ agents: Agent[] }>("/admin/agents");
    setAgents(res.agents);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.post("/admin/agents", form);
      showToast("Agent created.");
      setForm(emptyForm);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create agent");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(agent: Agent) {
    const next = agent.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    await api.patch(`/admin/agents/${agent.id}`, { status: next });
    showToast(`Agent ${next === "ACTIVE" ? "activated" : "suspended"}.`);
    load();
  }

  async function handleTopUp(agent: Agent) {
    const amount = window.prompt(`Top up float for ${agent.branchName} by how much?`, "1000000");
    if (!amount) return;
    try {
      await api.post(`/admin/agents/${agent.id}/float-topup`, { amount: Number(amount) });
      showToast("Float topped up.");
      load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "Could not top up float");
    }
  }

  return (
    <div>
      <div className="app-topbar">
        <h1>Agents</h1>
      </div>

      <div className="grid-2">
        <div className="table-wrap" style={{ gridColumn: "1 / -1" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Branch</th>
                <th>Location</th>
                <th>Status</th>
                <th>Float</th>
                <th>Commission</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={a.id}>
                  <td>{a.branchName}</td>
                  <td>
                    {a.city}, {a.country}
                  </td>
                  <td>
                    <span className={`badge ${a.status === "ACTIVE" ? "badge-success" : "badge-warning"}`}>{a.status}</span>
                  </td>
                  <td>{a.floatBalance.toLocaleString()}</td>
                  <td>
                    {a.commissionFixed} + {a.commissionPercent}%
                  </td>
                  <td>
                    <div className="gap-8">
                      <button className="btn btn-sm btn-outline" onClick={() => handleToggleStatus(a)}>
                        {a.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                      <button className="btn btn-sm btn-primary" onClick={() => handleTopUp(a)}>
                        Top up float
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {agents.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No agents yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-24" style={{ maxWidth: 640 }}>
        <h3>Onboard new agent</h3>
        <form className="form-grid mt-16" onSubmit={handleCreate}>
          {error && <div className="form-error">{error}</div>}
          <div className="grid-2">
            <div className="field">
              <label>Full name</label>
              <input className="input" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid-2">
            <div className="field">
              <label>Temporary password</label>
              <input className="input" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="grid-2">
            <div className="field">
              <label>Branch name</label>
              <input className="input" required value={form.branchName} onChange={(e) => setForm({ ...form, branchName: e.target.value })} />
            </div>
            <div className="field">
              <label>City</label>
              <input className="input" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
          </div>
          <div className="grid-2">
            <div className="field">
              <label>Country code</label>
              <select className="select" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
                <option value="UG">Uganda</option>
                <option value="KE">Kenya</option>
                <option value="TZ">Tanzania</option>
                <option value="RW">Rwanda</option>
                <option value="BI">Burundi</option>
                <option value="SS">South Sudan</option>
              </select>
            </div>
            <div className="field">
              <label>Business hours</label>
              <input className="input" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
            </div>
          </div>
          <div className="grid-3">
            <div className="field">
              <label>Starting float</label>
              <input className="input" type="number" value={form.floatBalance} onChange={(e) => setForm({ ...form, floatBalance: Number(e.target.value) })} />
            </div>
            <div className="field">
              <label>Commission fixed</label>
              <input className="input" type="number" step="0.01" value={form.commissionFixed} onChange={(e) => setForm({ ...form, commissionFixed: Number(e.target.value) })} />
            </div>
            <div className="field">
              <label>Commission %</label>
              <input className="input" type="number" step="0.01" value={form.commissionPercent} onChange={(e) => setForm({ ...form, commissionPercent: Number(e.target.value) })} />
            </div>
          </div>
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create agent"}
          </button>
        </form>
      </div>
    </div>
  );
}
