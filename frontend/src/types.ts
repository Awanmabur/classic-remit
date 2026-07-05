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

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  kycStatus: KycStatus;
  countryOfResidence: string | null;
}

export interface Recipient {
  id: string;
  fullName: string;
  phone: string;
  countryCode: string;
  city: string;
  relationship?: string | null;
}

export interface Agent {
  id: string;
  branchName: string;
  country: string;
  city: string;
  hours?: string | null;
  status: "ACTIVE" | "SUSPENDED" | "PENDING";
  floatBalance: number;
  commissionFixed: number;
  commissionPercent: number;
  user?: { fullName: string; email: string; phone: string | null };
}

export interface Transfer {
  id: string;
  reference: string;
  senderId: string;
  recipientId: string;
  sendAmount: number;
  sendCurrency: string;
  receiveAmount: number;
  receiveCurrency: string;
  rate: number;
  fixedFee: number;
  percentFee: number;
  totalFee: number;
  totalToPay: number;
  purpose?: string | null;
  agentId?: string | null;
  status: TransferStatus;
  pickupCode?: string | null;
  pickupCodeExpiresAt?: string | null;
  pickupAttempts: number;
  onHoldReason?: string | null;
  createdAt: string;
  paidAt?: string | null;
  paidOutAt?: string | null;
  recipient?: Recipient;
  agent?: Agent | null;
  sender?: { fullName: string; email: string };
}

export interface Quote {
  sendAmount: number;
  sendCurrency: string;
  receiveCurrency: string;
  fixedFee: number;
  percentFee: number;
  totalFee: number;
  totalToPay: number;
  baseRate: number;
  appliedRate: number;
  receiveAmount: number;
}

export interface Country {
  code: string;
  name: string;
  currency: string;
  isSendSide: boolean;
  isReceiveSide: boolean;
  active: boolean;
}
