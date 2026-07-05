import fetch from "node-fetch";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";

interface SendResult {
  provider: string;
  status: "SENT" | "FAILED";
}

async function sendViaConsole(phone: string, message: string): Promise<SendResult> {
  // eslint-disable-next-line no-console
  console.log(`[SMS:console] to=${phone} :: ${message}`);
  return { provider: "console", status: "SENT" };
}

async function sendViaAfricasTalking(phone: string, message: string): Promise<SendResult> {
  if (!env.sms.africastalkingApiKey || !env.sms.africastalkingUsername) {
    // eslint-disable-next-line no-console
    console.warn("[SMS:africastalking] Missing credentials, falling back to console log");
    return sendViaConsole(phone, message);
  }

  try {
    const body = new URLSearchParams({
      username: env.sms.africastalkingUsername,
      to: phone,
      message,
      from: env.sms.senderId,
    });

    const response = await fetch("https://api.africastalking.com/version1/messaging", {
      method: "POST",
      headers: {
        apiKey: env.sms.africastalkingApiKey,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body,
    });

    if (!response.ok) {
      return { provider: "africastalking", status: "FAILED" };
    }
    return { provider: "africastalking", status: "SENT" };
  } catch {
    return { provider: "africastalking", status: "FAILED" };
  }
}

export async function sendSms(params: {
  phone: string;
  message: string;
  transferId?: string;
}): Promise<SendResult> {
  const result =
    env.sms.provider === "africastalking"
      ? await sendViaAfricasTalking(params.phone, params.message)
      : await sendViaConsole(params.phone, params.message);

  await prisma.smsLog.create({
    data: {
      transferId: params.transferId,
      phone: params.phone,
      message: params.message,
      provider: result.provider,
      status: result.status,
    },
  });

  return result;
}

export function buildPickupSms(params: {
  reference: string;
  receiveAmount: number;
  receiveCurrency: string;
  pickupCode: string;
  agentBranch: string;
  agentCity: string;
  expiresAt: Date;
}): string {
  const amount = params.receiveAmount.toLocaleString();
  const expiry = params.expiresAt.toLocaleDateString();
  return (
    `ClassicRemit: You have ${amount} ${params.receiveCurrency} ready for pickup ` +
    `(ref ${params.reference}). Code: ${params.pickupCode}. Collect at ${params.agentBranch}, ` +
    `${params.agentCity} before ${expiry}. Bring your ID. Support: ${env.supportPhone}.`
  );
}
