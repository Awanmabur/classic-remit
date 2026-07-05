import { Outlet } from "react-router-dom";
import { AppLayout } from "../components/AppLayout";

const LINKS = [
  { to: "/admin", label: "Overview", icon: "📊", end: true },
  { to: "/admin/transfers", label: "Transfers", icon: "🔁" },
  { to: "/admin/agents", label: "Agents", icon: "🏪" },
  { to: "/admin/pricing", label: "Rates & fees", icon: "💱" },
  { to: "/admin/compliance", label: "Compliance", icon: "🪪" },
  { to: "/admin/users", label: "Users", icon: "👥" },
  { to: "/admin/audit-logs", label: "Audit logs", icon: "📜" },
  { to: "/admin/reports", label: "Reports", icon: "📈" },
];

export function AdminLayout() {
  return (
    <AppLayout links={LINKS} roleLabel="Admin console">
      <Outlet />
    </AppLayout>
  );
}
