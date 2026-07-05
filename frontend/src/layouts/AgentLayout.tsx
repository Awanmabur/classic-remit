import { Outlet } from "react-router-dom";
import { AppLayout } from "../components/AppLayout";

const LINKS = [{ to: "/agent", label: "Payouts", icon: "🏪", end: true }];

export function AgentLayout() {
  return (
    <AppLayout links={LINKS} roleLabel="Agent portal">
      <Outlet />
    </AppLayout>
  );
}
