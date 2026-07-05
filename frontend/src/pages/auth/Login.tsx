import { FormEvent, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../api/client";

function dashboardPathForRole(role: string) {
  if (role === "AGENT") return "/agent";
  if (["ADMIN", "SUPER_ADMIN", "SUPPORT", "COMPLIANCE"].includes(role)) return "/admin";
  return "/app";
}

export function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email, password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || dashboardPathForRole(user.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <NavLink className="brand" to="/" style={{ marginBottom: 18 }}>
          <span className="brand-mark">CR</span>
          <span>ClassicRemit</span>
        </NavLink>

        <div className="auth-tabs">
          <span className="auth-tab active">Login</span>
          <NavLink className="auth-tab" to="/register" style={{ textAlign: "center" }}>
            Register
          </NavLink>
        </div>

        <h3>Access your account</h3>
        <p className="muted mt-8">Senders, agents, and staff all sign in here.</p>

        <form className="form-grid mt-16" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}
          <div className="field">
            <label>Email</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="form-hint mt-16">
          Demo sender: sender@example.com / SenderPass123! · Demo agent: agent.kampala@classicremit.example /
          AgentPass123! · Demo admin: admin@classicremit.example / AdminPass123!
        </p>
      </div>
    </div>
  );
}
