import { customAlphabet } from "nanoid";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { AppError, NotFoundError } from "../../utils/errors";
import { recordAudit } from "../../utils/audit";
import { buildQuote } from "./quote";
import { sendSms, buildPickupSms } from "../sms/smsService";
import { Transfer } from "@prisma/client";
import { TransferStatus } from "../../types";

const referenceId = customAlphabet("0123456789ABCDEFGHJKLMNPQRSTUVWXYZ", 10);
const pickupCodeId = customAlphabet("0123456789", 6);

export interface CreateTransferInput {
  senderId: string;
  sendAmount: number;
  sendCurrency: string;
  receiveCurrency: string;
  receiveCountryCode: string;
  purpose?: string;
  recipient: {
    id?: string;
    fullName: string;
    phone: string;
    city: string;
    relationship?: string;
  };
}

async function pickAgent(receiveCountryCode: string, city: string) {
  const cityMatch = await prisma.agent.findFirst({
    where: { country: receiveCountryCode, city, status: "ACTIVE" },
    orderBy: { floatBalance: "desc" },
  });
  if (cityMatch) return cityMatch;

  return prisma.agent.findFirst({
    where: { country: receiveCountryCode, status: "ACTIVE" },
    orderBy: { floatBalance: "desc" },
  });
}

export async function createTransfer(input: CreateTransferInput): Promise<Transfer> {
  const quote = await buildQuote({
    sendAmount: input.sendAmount,
    sendCurrency: input.sendCurrency,
    receiveCurrency: input.receiveCurrency,
    receiveCountryCode: input.receiveCountryCode,
  });

  const recipient = input.recipient.id
    ? await prisma.recipient.findFirst({
        where: { id: input.recipient.id, senderId: input.senderId },
      })
    : await prisma.recipient.create({
        data: {
          senderId: input.senderId,
          fullName: input.recipient.fullName,
          phone: input.recipient.phone,
          countryCode: input.receiveCountryCode,
          city: input.recipient.city,
          relationship: input.recipient.relationship,
        },
      });

  if (!recipient) throw new NotFoundError("Recipient not found");

  const agent = await pickAgent(input.receiveCountryCode, input.recipient.city);

  const transfer = await prisma.transfer.create({
    data: {
      reference: `CR-${referenceId()}`,
      senderId: input.senderId,
      recipientId: recipient.id,
      sendAmount: quote.sendAmount,
      sendCurrency: quote.sendCurrency,
      receiveAmount: quote.receiveAmount,
      receiveCurrency: quote.receiveCurrency,
      rate: quote.appliedRate,
      fixedFee: quote.fixedFee,
      percentFee: quote.percentFee,
      totalFee: quote.totalFee,
      totalToPay: quote.totalToPay,
      purpose: input.purpose,
      agentId: agent?.id,
      status: "AWAITING_PAYMENT",
    },
  });

  await recordAudit({
    actorId: input.senderId,
    transferId: transfer.id,
    action: "TRANSFER_CREATED",
    details: { reference: transfer.reference },
  });

  return transfer;
}

export async function getTransferOrThrow(id: string) {
  const transfer = await prisma.transfer.findUnique({
    where: { id },
    include: { recipient: true, agent: { include: { user: true } }, sender: true },
  });
  if (!transfer) throw new NotFoundError("Transfer not found");
  return transfer;
}

function isComplianceHoldRequired(transfer: Transfer, senderKycVerified: boolean) {
  return transfer.sendAmount >= env.complianceReviewThreshold || !senderKycVerified;
}

export async function markPaymentConfirmed(transferId: string, pesapalStatus: string) {
  const transfer = await prisma.transfer.findUnique({
    where: { id: transferId },
    include: { sender: true, recipient: true, agent: { include: { user: true } } },
  });
  if (!transfer) throw new NotFoundError("Transfer not found");

  if (transfer.status === "PAID_OUT" || transfer.status === "PAID") {
    return transfer;
  }

  const updated = await prisma.transfer.update({
    where: { id: transferId },
    data: { status: "PAID", pesapalStatus, paidAt: new Date() },
  });

  await recordAudit({ transferId, action: "PAYMENT_CONFIRMED", details: { pesapalStatus } });

  const holdRequired = isComplianceHoldRequired(
    updated,
    transfer.sender.kycStatus === "VERIFIED",
  );

  if (holdRequired) {
    await prisma.transfer.update({
      where: { id: transferId },
      data: { status: "ON_HOLD", onHoldReason: "Compliance review required" },
    });
    await prisma.complianceFlag.create({
      data: {
        transferId,
        reason:
          transfer.sendAmount >= env.complianceReviewThreshold
            ? "Amount exceeds automatic review threshold"
            : "Sender KYC not verified",
      },
    });
    await recordAudit({ transferId, action: "COMPLIANCE_HOLD_CREATED" });
    return prisma.transfer.findUniqueOrThrow({ where: { id: transferId } });
  }

  return releaseForPayout(transferId);
}

export async function releaseForPayout(transferId: string) {
  const transfer = await prisma.transfer.findUnique({
    where: { id: transferId },
    include: { recipient: true, agent: { include: { user: true } } },
  });
  if (!transfer) throw new NotFoundError("Transfer not found");
  if (!transfer.agent) {
    throw new AppError("No agent assigned to this transfer yet; assign one before release");
  }

  const pickupCode = pickupCodeId();
  const expiresAt = new Date(Date.now() + env.transferCodeExpiryHours * 60 * 60 * 1000);

  const updated = await prisma.transfer.update({
    where: { id: transferId },
    data: {
      status: "READY_FOR_PAYOUT",
      pickupCode,
      pickupCodeExpiresAt: expiresAt,
      onHoldReason: null,
    },
  });

  const message = buildPickupSms({
    reference: transfer.reference,
    receiveAmount: transfer.receiveAmount,
    receiveCurrency: transfer.receiveCurrency,
    pickupCode,
    agentBranch: transfer.agent.branchName,
    agentCity: transfer.agent.city,
    expiresAt,
  });

  await sendSms({ phone: transfer.recipient.phone, message, transferId });
  await recordAudit({ transferId, action: "PICKUP_SMS_SENT" });

  return updated;
}

export async function listSenderTransfers(senderId: string) {
  return prisma.transfer.findMany({
    where: { senderId },
    include: { recipient: true, agent: true },
    orderBy: { createdAt: "desc" },
  });
}

export function assertTransferOwnedBySender(transfer: { senderId: string }, senderId: string) {
  if (transfer.senderId !== senderId) {
    throw new AppError("You do not have access to this transfer", 403);
  }
}

export const TERMINAL_STATUSES: TransferStatus[] = [
  "PAID_OUT",
  "EXPIRED",
  "REFUNDED",
  "CANCELLED",
  "FAILED",
];
