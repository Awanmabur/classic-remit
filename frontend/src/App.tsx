import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { ProtectedRoute } from "./components/ProtectedRoute";

import { MarketingLayout } from "./layouts/MarketingLayout";
import { Home } from "./pages/marketing/Home";
import { HowItWorks } from "./pages/marketing/HowItWorks";
import { Fees } from "./pages/marketing/Fees";
import { Countries } from "./pages/marketing/Countries";
import { Agents } from "./pages/marketing/Agents";
import { Security } from "./pages/marketing/Security";
import { FAQ } from "./pages/marketing/FAQ";
import { Contact } from "./pages/marketing/Contact";

import { Login } from "./pages/auth/Login";
import { Register } from "./pages/auth/Register";

import { SenderLayout } from "./layouts/SenderLayout";
import { SenderDashboard } from "./pages/sender/SenderDashboard";
import { SendMoney } from "./pages/sender/SendMoney";
import { TransferDetail } from "./pages/sender/TransferDetail";
import { MockCheckout } from "./pages/sender/MockCheckout";
import { TransferCallback } from "./pages/sender/TransferCallback";

import { AgentLayout } from "./layouts/AgentLayout";
import { AgentDashboard } from "./pages/agent/AgentDashboard";
import { AgentPayoutVerify } from "./pages/agent/AgentPayoutVerify";

import { AdminLayout } from "./layouts/AdminLayout";
import { AdminOverview } from "./pages/admin/AdminOverview";
import { AdminTransfers } from "./pages/admin/AdminTransfers";
import { AdminAgents } from "./pages/admin/AdminAgents";
import { AdminPricing } from "./pages/admin/AdminPricing";
import { AdminCompliance } from "./pages/admin/AdminCompliance";
import { AdminUsers } from "./pages/admin/AdminUsers";
import { AdminAuditLogs } from "./pages/admin/AdminAuditLogs";
import { AdminReports } from "./pages/admin/AdminReports";

const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "SUPPORT", "COMPLIANCE"] as const;

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route element={<MarketingLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/fees" element={<Fees />} />
              <Route path="/countries" element={<Countries />} />
              <Route path="/agents" element={<Agents />} />
              <Route path="/security" element={<Security />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/contact" element={<Contact />} />
            </Route>

            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route
              path="/transfer/mock-checkout"
              element={
                <ProtectedRoute roles={["SENDER"]}>
                  <MockCheckout />
                </ProtectedRoute>
              }
            />
            <Route
              path="/transfer/callback"
              element={
                <ProtectedRoute roles={["SENDER"]}>
                  <TransferCallback />
                </ProtectedRoute>
              }
            />

            <Route
              path="/app"
              element={
                <ProtectedRoute roles={["SENDER"]}>
                  <SenderLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<SenderDashboard />} />
              <Route path="send" element={<SendMoney />} />
              <Route path="transfer/:id" element={<TransferDetail />} />
            </Route>

            <Route
              path="/agent"
              element={
                <ProtectedRoute roles={["AGENT"]}>
                  <AgentLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AgentDashboard />} />
              <Route path="payout/:id" element={<AgentPayoutVerify />} />
            </Route>

            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={[...ADMIN_ROLES]}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="transfers" element={<AdminTransfers />} />
              <Route path="agents" element={<AdminAgents />} />
              <Route path="pricing" element={<AdminPricing />} />
              <Route path="compliance" element={<AdminCompliance />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="audit-logs" element={<AdminAuditLogs />} />
              <Route path="reports" element={<AdminReports />} />
            </Route>

            <Route path="*" element={<Home />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
