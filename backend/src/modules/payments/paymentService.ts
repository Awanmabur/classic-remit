import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { AppError, NotFoundError } from "../../utils/errors";
import { recordAudit } from "../../utils/audit";
import { markPaymentConfirmed } from "../transfers/transferService";
import {
  pesapalConfigured,
  submitOrder,
  getTransactionStatus,
  registerIpnUrl,
} from "./pesapalClient";

let cachedIpnId: string | null = env.pesapal.ipnId || null;

async function resolveIpnId(): Promise<string> {
  if (cachedIpnId) return cachedIpnId;
  cachedIpnId = await registerIpnUrl();
  return cachedIpnId;
}

export interface InitiatePaymentResult {
  mode: "pesapal" | "mock";
  redirectUrl: string;
  orderTrackingId: string;
}

export async function initiateTransferPayment(transferId: string): Promise<InitiatePaymentResult> {
  const transfer = await prisma.transfer.findUnique({
    where: { id: transferId },
    include: { sender: true, recipient: true },
  });
  if (!transfer) throw new NotFoundError("Transfer not found");

  if (transfer.status !== "AWAITING_PAYMENT" && transfer.status !== "PAYMENT_PENDING") {
    throw new AppError(`Cannot initiate payment for a transfer in status ${transfer.status}`);
  }

  const callbackUrl = `${env.frontendBaseUrl}/transfer/callback?transferId=${transfer.id}`;

  if (!pesapalConfigured()) {
    const orderTrackingId = `MOCK-${transfer.reference}`;
    await prisma.transfer.update({
      where: { id: transferId },
      data: {
        status: "PAYMENT_PENDING",
        pesapalOrderTrackingId: orderTrackingId,
        pesapalMerchantRef: transfer.reference,
      },
    });
    await recordAudit({ transferId, action: "MOCK_PAYMENT_INITIATED" });
    return {
      mode: "mock",
      redirectUrl: `${env.frontendBaseUrl}/transfer/mock-checkout?transferId=${transfer.id}`,
      orderTrackingId,
    };
  }

  const notificationId = await resolveIpnId();
  const order = await submitOrder({
    merchantReference: transfer.reference,
    amount: transfer.totalToPay,
    currency: transfer.sendCurrency,
    description: `ClassicRemit transfer ${transfer.reference}`,
    callbackUrl,
    notificationId,
    billing: {
      email: transfer.sender.email,
      phone: transfer.sender.phone || undefined,
      firstName: transfer.sender.fullName.split(" ")[0] || transfer.sender.fullName,
      lastName: transfer.sender.fullName.split(" ").slice(1).join(" ") || transfer.sender.fullName,
    },
  });

  await prisma.transfer.update({
    where: { id: transferId },
    data: {
      status: "PAYMENT_PENDING",
      pesapalOrderTrackingId: order.orderTrackingId,
      pesapalMerchantRef: order.merchantReference,
    },
  });
  await recordAudit({ transferId, action: "PESAPAL_ORDER_SUBMITTED", details: order });

  return { mode: "pesapal", redirectUrl: order.redirectUrl, orderTrackingId: order.orderTrackingId };
}

export async function reconcileTransferStatus(orderTrackingId: string) {
  const transfer = await prisma.transfer.findFirst({
    where: { pesapalOrderTrackingId: orderTrackingId },
  });
  if (!transfer) throw new NotFoundError("Transfer not found for this order tracking id");

  if (transfer.status === "PAID" || transfer.status === "ON_HOLD" || transfer.status === "READY_FOR_PAYOUT" || transfer.status === "PAID_OUT") {
    return transfer;
  }

  if (!pesapalConfigured()) {
    return transfer;
  }

  const statusResult = await getTransactionStatus(orderTrackingId);

  await prisma.paymentEvent.create({
    data: {
      transferId: transfer.id,
      type: "STATUS_CHECK",
      status: statusResult.paymentStatus,
      rawPayload: JSON.stringify(statusResult.raw),
    },
  });

  if (statusResult.paymentStatus === "COMPLETED") {
    return markPaymentConfirmed(transfer.id, statusResult.paymentStatus);
  }

  if (statusResult.paymentStatus === "FAILED" || statusResult.paymentStatus === "INVALID") {
    await prisma.transfer.update({ where: { id: transfer.id }, data: { status: "FAILED" } });
    await recordAudit({ transferId: transfer.id, action: "PAYMENT_FAILED", details: statusResult });
  }

  return prisma.transfer.findUniqueOrThrow({ where: { id: transfer.id } });
}

export async function confirmMockPayment(transferId: string, outcome: "success" | "failure") {
  const transfer = await prisma.transfer.findUnique({ where: { id: transferId } });
  if (!transfer) throw new NotFoundError("Transfer not found");
  if (pesapalConfigured()) {
    throw new AppError("Mock payment confirmation is disabled when Pesapal is configured");
  }

  await prisma.paymentEvent.create({
    data: {
      transferId,
      type: "MOCK_STATUS_CHECK",
      status: outcome === "success" ? "COMPLETED" : "FAILED",
    },
  });

  if (outcome === "success") {
    return markPaymentConfirmed(transferId, "COMPLETED");
  }

  await prisma.transfer.update({ where: { id: transferId }, data: { status: "FAILED" } });
  await recordAudit({ transferId, action: "MOCK_PAYMENT_FAILED" });
  return prisma.transfer.findUniqueOrThrow({ where: { id: transferId } });
}
