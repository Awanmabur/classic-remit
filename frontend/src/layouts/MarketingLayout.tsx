import { Outlet } from "react-router-dom";
import { MarketingNavbar } from "../components/MarketingNavbar";
import { MarketingFooter } from "../components/MarketingFooter";

export function MarketingLayout() {
  return (
    <>
      <div className="top-alert" style={{ background: "#0b3b47", color: "#fff", fontSize: 14, padding: "9px 16px", textAlign: "center" }}>
        <strong style={{ color: "#ffd99a" }}>Live demo:</strong> Pesapal checkout falls back to a mock payment flow when sandbox keys are not configured.
      </div>
      <MarketingNavbar />
      <main>
        <Outlet />
      </main>
      <MarketingFooter />
    </>
  );
}
