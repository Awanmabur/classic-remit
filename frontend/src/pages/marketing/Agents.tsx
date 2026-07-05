import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/client";

interface AgentLocation {
  id: string;
  branchName: string;
  country: string;
  city: string;
  hours?: string | null;
  status: string;
}

const COUNTRY_LABELS: Record<string, string> = {
  UG: "Uganda",
  KE: "Kenya",
  TZ: "Tanzania",
  RW: "Rwanda",
  BI: "Burundi",
  SS: "South Sudan",
};

export function Agents() {
  const [agents, setAgents] = useState<AgentLocation[]>([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.get<{ agents: AgentLocation[] }>("/transfers/agent-locations").then((res) => setAgents(res.agents));
  }, []);

  const countries = useMemo(() => Array.from(new Set(agents.map((a) => a.country))), [agents]);

  const filtered = agents.filter((a) => {
    const countryMatch = filter === "all" || a.country === filter;
    const term = search.trim().toLowerCase();
    const termMatch = !term || `${a.country} ${a.city} ${a.branchName}`.toLowerCase().includes(term);
    return countryMatch && termMatch;
  });

  return (
    <div className="container">
      <div className="page-hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> Trusted pickup network
        </div>
        <h1>Agent locations for secure cash payout.</h1>
        <p>
          Agents never pay out based on SMS alone. Every payout is verified in the agent portal using pickup code,
          transaction status, recipient phone, and recipient ID.
        </p>
      </div>

      <section className="section">
        <div className="flex-between mt-8" style={{ marginBottom: 18, flexWrap: "wrap" }}>
          <div className="gap-8">
            <button className={`btn ${filter === "all" ? "btn-primary" : "btn-outline"} btn-sm`} onClick={() => setFilter("all")}>
              All
            </button>
            {countries.map((c) => (
              <button
                key={c}
                className={`btn ${filter === c ? "btn-primary" : "btn-outline"} btn-sm`}
                onClick={() => setFilter(c)}
              >
                {COUNTRY_LABELS[c] || c}
              </button>
            ))}
          </div>
          <input
            className="input"
            style={{ maxWidth: 320 }}
            placeholder="Search city or branch"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="grid-3">
          {filtered.map((agent) => (
            <article className="card" key={agent.id}>
              <div className="icon-box">🏪</div>
              <h3>{agent.branchName}</h3>
              <p className="muted mt-8">
                {agent.city}, {COUNTRY_LABELS[agent.country] || agent.country}
              </p>
              <div className="gap-8 mt-16">
                <span className="badge">{agent.hours || "Business hours"}</span>
                <span className="badge badge-success">{agent.status}</span>
                <span className="badge">Cash pickup</span>
              </div>
            </article>
          ))}
          {filtered.length === 0 && (
            <div className="card">
              <h3>No agents found</h3>
              <p className="muted mt-8">Try a different country or city.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
