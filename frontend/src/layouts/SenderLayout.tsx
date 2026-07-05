import { Outlet } from "react-router-dom";
import { AppLayout } from "../components/AppLayout";

const LINKS = [
  { to: "/app", label: "My transfers", icon: "📄", end: true },
  { to: "/app/send", label: "Send money", icon: "💸" },
];

export function SenderLayout() {
  return (
    <AppLayout links={LINKS} roleLabel="Sender portal">
      <Outlet />
    </AppLayout>
  );
}
