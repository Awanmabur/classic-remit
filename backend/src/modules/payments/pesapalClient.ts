import fetch from "node-fetch";
import { env } from "../../config/env";

const BASE_URL =
  env.pesapal.environment === "live"
    ? "https://pay.pesapal.com/v3"
    : "https://cybqa.pesapal.com/pesapalv3";

let cachedToken: { token: string; expiresAt: number } | null = null;

export function pesapalConfigured(): boolean {
  return Boolean(env.pesapal.consumerKey && env.pesapal.consumerSecret);
}

export async function getPesapalToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 5000) {
    return cachedToken.token;
  }

  const response = await fetch(`${BASE_URL}/api/Auth/RequestToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      consumer_key: env.pesapal.consumerKey,
      consumer_secret: env.pesapal.consumerSecret,
    }),
  });

  const data = (await response.json()) as { token?: string; error?: unknown; message?: string };
  if (!response.ok || !data.token) {
    throw new Error(`Pesapal auth failed: ${data.message || response.statusText}`);
  }

  cachedToken = { token: data.token, expiresAt: Date.now() + 4 * 60 * 1000 };
  return data.token;
}

export async function registerIpnUrl(): Promise<string> {
  const token = await getPesapalToken();
  const response = await fetch(`${BASE_URL}/api/URLSetup/RegisterIPN`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ url: env.pesapal.ipnUrl, ipn_notification_type: "GET" }),
  });
  const data = (await response.json()) as { ipn_id?: string; message?: string };
  if (!response.ok || !data.ipn_id) {
    throw new Error(`Pesapal IPN registration failed: ${data.message || response.statusText}`);
  }
  return data.ipn_id;
}

export interface SubmitOrderParams {
  merchantReference: string;
  amount: number;
  currency: string;
  description: string;
  callbackUrl: string;
  notificationId: string;
  billing: {
    email: string;
    phone?: string;
    firstName: string;
    lastName: string;
    countryCode?: string;
  };
}

export interface SubmitOrderResult {
  orderTrackingId: string;
  merchantReference: string;
  redirectUrl: string;
}

export async function submitOrder(params: SubmitOrderParams): Promise<SubmitOrderResult> {
  const token = await getPesapalToken();
  const response = await fetch(`${BASE_URL}/api/Transactions/SubmitOrderRequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      id: params.merchantReference,
      currency: params.currency,
      amount: params.amount,
      description: params.description,
      callback_url: params.callbackUrl,
      notification_id: params.notificationId,
      billing_address: {
        email_address: params.billing.email,
        phone_number: params.billing.phone || "",
        first_name: params.billing.firstName,
        last_name: params.billing.lastName,
        country_code: params.billing.countryCode || "",
      },
    }),
  });

  const data = (await response.json()) as {
    order_tracking_id?: string;
    merchant_reference?: string;
    redirect_url?: string;
    error?: { message?: string };
    message?: string;
  };

  if (!response.ok || !data.order_tracking_id || !data.redirect_url) {
    throw new Error(
      `Pesapal SubmitOrderRequest failed: ${data.error?.message || data.message || response.statusText}`,
    );
  }

  return {
    orderTrackingId: data.order_tracking_id,
    merchantReference: data.merchant_reference || params.merchantReference,
    redirectUrl: data.redirect_url,
  };
}

export type PesapalPaymentStatus = "COMPLETED" | "FAILED" | "PENDING" | "REVERSED" | "INVALID";

export interface TransactionStatusResult {
  paymentStatus: PesapalPaymentStatus;
  statusCode: number;
  paymentMethod?: string;
  confirmationCode?: string;
  amount?: number;
  currency?: string;
  raw: unknown;
}

const STATUS_CODE_MAP: Record<number, PesapalPaymentStatus> = {
  0: "INVALID",
  1: "COMPLETED",
  2: "FAILED",
  3: "REVERSED",
};

export async function getTransactionStatus(orderTrackingId: string): Promise<TransactionStatusResult> {
  const token = await getPesapalToken();
  const response = await fetch(
    `${BASE_URL}/api/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(orderTrackingId)}`,
    {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    },
  );

  const data = (await response.json()) as {
    payment_status_description?: string;
    status_code?: number;
    payment_method?: string;
    confirmation_code?: string;
    amount?: number;
    currency?: string;
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new Error(`Pesapal GetTransactionStatus failed: ${data.error?.message || response.statusText}`);
  }

  const statusCode = data.status_code ?? 0;
  const paymentStatus =
    STATUS_CODE_MAP[statusCode] ||
    (data.payment_status_description?.toUpperCase() as PesapalPaymentStatus) ||
    "PENDING";

  return {
    paymentStatus,
    statusCode,
    paymentMethod: data.payment_method,
    confirmationCode: data.confirmation_code,
    amount: data.amount,
    currency: data.currency,
    raw: data,
  };
}
