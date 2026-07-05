import "dotenv/config";

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export const env = {
  port: num(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: process.env.DATABASE_URL || "file:./dev.db",

  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",

  appBaseUrl: process.env.APP_BASE_URL || "http://localhost:4000",
  frontendBaseUrl: process.env.FRONTEND_BASE_URL || "http://localhost:5173",

  pesapal: {
    consumerKey: process.env.PESAPAL_CONSUMER_KEY || "",
    consumerSecret: process.env.PESAPAL_CONSUMER_SECRET || "",
    environment: process.env.PESAPAL_ENVIRONMENT || "sandbox",
    callbackUrl:
      process.env.PESAPAL_CALLBACK_URL ||
      "http://localhost:5173/transfer/callback",
    ipnUrl:
      process.env.PESAPAL_IPN_URL ||
      "http://localhost:4000/api/payments/pesapal/ipn",
    ipnId: process.env.PESAPAL_IPN_ID || "",
  },

  sms: {
    provider: process.env.SMS_PROVIDER || "console",
    africastalkingApiKey: process.env.AFRICASTALKING_API_KEY || "",
    africastalkingUsername: process.env.AFRICASTALKING_USERNAME || "",
    senderId: process.env.SMS_SENDER_ID || "ClassicRemit",
  },

  defaultSendCurrency: process.env.DEFAULT_SEND_CURRENCY || "USD",
  defaultReceiveCurrency: process.env.DEFAULT_RECEIVE_CURRENCY || "UGX",
  transferCodeExpiryHours: num(process.env.TRANSFER_CODE_EXPIRY_HOURS, 72),
  maxPickupAttempts: num(process.env.MAX_PICKUP_ATTEMPTS, 3),
  minTransferAmount: num(process.env.MIN_TRANSFER_AMOUNT, 10),
  maxTransferAmount: num(process.env.MAX_TRANSFER_AMOUNT, 5000),
  complianceReviewThreshold: num(process.env.COMPLIANCE_REVIEW_THRESHOLD, 1000),

  supportPhone: process.env.SUPPORT_PHONE || "+256 700 000 000",
  supportEmail: process.env.SUPPORT_EMAIL || "support@classicremit.example",

  platformFeeFixed: num(process.env.PLATFORM_FEE_FIXED, 3.5),
  platformFeePercent: num(process.env.PLATFORM_FEE_PERCENT, 1.5),
  fxMarginPercent: num(process.env.FX_MARGIN_PERCENT, 1.5),
  agentCommissionFixed: num(process.env.AGENT_COMMISSION_FIXED, 0.5),
  agentCommissionPercent: num(process.env.AGENT_COMMISSION_PERCENT, 0.3),
};
