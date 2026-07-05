export type Role = "SENDER" | "AGENT" | "ADMIN" | "SUPER_ADMIN" | "SUPPORT" | "COMPLIANCE";

export type KycStatus = "UNVERIFIED" | "PENDING" | "VERIFIED" | "REJECTED";

export type TransferStatus =
  | "AWAITING_PAYMENT"
  | "PAYMENT_PENDING"
  | "PAID"
  | "ON_HOLD"
  | "READY_FOR_PAYOUT"
  | "PAID_OUT"
  | "EXPIRED"
  | "REFUNDED"
  | "CANCELLED"
  | "FAILED";

export type AgentStatus = "ACTIVE" | "SUSPENDED" | "PENDING";
