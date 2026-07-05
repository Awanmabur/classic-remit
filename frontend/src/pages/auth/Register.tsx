import { FormEvent, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../api/client";

const COUNTRIES = ["United States", "United Kingdom", "Canada", "Germany", "UAE", "Australia"];

export function Register() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    countryOfResidence: COUNTRIES[0],
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(form);
      navigate("/app");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed");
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
          <NavLink className="auth-tab" to="/login" style={{ textAlign: "center" }}>
            Login
          </NavLink>
          <span className="auth-tab active">Register</span>
        </div>

        <h3>Create sender account</h3>
        <p className="muted mt-8">Register to send money and track transfers.</p>

        <form className="form-grid mt-16" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}
          <div className="field">
            <label>Full legal name</label>
            <input
              className="input"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Your legal name"
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              className="input"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
          </div>
          <div className="field">
            <label>Phone</label>
            <input
              className="input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 415 555 0100"
            />
          </div>
          <div className="field">
            <label>Country of residence</label>
            <select
              className="select"
              value={form.countryOfResidence}
              onChange={(e) => setForm({ ...form, countryOfResidence: e.target.value })}
            >
              {COUNTRIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="At least 8 characters"
            />
          </div>
          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
