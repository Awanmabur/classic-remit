import { ReactNode, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export interface SidebarLink {
  to: string;
  label: string;
  icon: string;
  end?: boolean;
}

export function AppLayout({
  links,
  roleLabel,
  children,
}: {
  links: SidebarLink[];
  roleLabel: string;
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [initials] = useState(() => (user?.fullName || "?").split(" ").map((p) => p[0]).slice(0, 2).join(""));

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">CR</span>
          <span>ClassicRemit</span>
        </NavLink>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `app-sidebar-link${isActive ? " active" : ""}`}
          >
            <span>{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
        <button className="app-sidebar-link" style={{ marginTop: 10 }} onClick={handleLogout}>
          <span>↩</span>
          <span>Log out</span>
        </button>
        <div className="app-sidebar-foot">{roleLabel}</div>
      </aside>
      <main className="app-main">
        <div className="app-topbar">
          <div />
          <div className="user-chip">
            <span className="user-avatar">{initials}</span>
            <span>{user?.fullName}</span>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
