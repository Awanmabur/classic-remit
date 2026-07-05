import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/how-it-works", label: "How it works" },
  { to: "/fees", label: "Fees" },
  { to: "/countries", label: "Countries" },
  { to: "/agents", label: "Agents" },
  { to: "/security", label: "Security" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
];

export function MarketingNavbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  function dashboardPath() {
    if (!user) return "/login";
    if (user.role === "AGENT") return "/agent";
    if (["ADMIN", "SUPER_ADMIN", "SUPPORT", "COMPLIANCE"].includes(user.role)) return "/admin";
    return "/app";
  }

  return (
    <header className="navbar-wrap">
      <nav className="navbar container" aria-label="Main navigation">
        <NavLink className="brand" to="/">
          <span className="brand-mark">CR</span>
          <span>ClassicRemit</span>
        </NavLink>

        <button className="menu-btn" aria-label="Open menu" onClick={() => setOpen((v) => !v)}>
          ☰
        </button>

        <div className={`nav-links${open ? " open" : ""}`}>
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="nav-actions">
          {user ? (
            <button className="btn btn-light" onClick={() => navigate(dashboardPath())}>
              Dashboard
            </button>
          ) : (
            <button className="btn btn-light" onClick={() => navigate("/login")}>
              Login
            </button>
          )}
          <button className="btn btn-primary" onClick={() => navigate(user ? dashboardPath() : "/register")}>
            Send money
          </button>
        </div>
      </nav>
    </header>
  );
}
