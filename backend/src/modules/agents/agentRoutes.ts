import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { asyncHandler } from "../../utils/asyncHandler";
import { requireAuth, requireRole } from "../../middleware/auth";
import { AppError, ForbiddenError, NotFoundError } from "../../utils/errors";
import { recordAudit } from "../../utils/audit";
import { env } from "../../config/env";

const router = Router();

router.use(requireAuth, requireRole("AGENT"));

async function getAgentProfile(userId: string) {
  const agent = await prisma.agent.findUnique({ where: { userId } });
  if (!agent) throw new NotFoundError("Agent profile not found for this user");
  return agent;
}

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const agent = await getAgentProfile(req.user!.sub);
    res.json({ agent });
  }),
);

router.get(
  "/payouts",
  asyncHandler(async (req, res) => {
    const agent = await getAgentProfile(req.user!.sub);
    const status = typeof req.query.status === "string" ? req.query.status : undefined;

    const transfers = await prisma.transfer.findMany({
      where: {
        agentId: agent.id,
        status: status ? (status as "READY_FOR_PAYOUT") : { in: ["READY_FOR_PAYOUT", "PAID_OUT"] },
      },
      include: { recipient: true, sender: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
    });

    res.json({ transfers });
  }),
);

const verifySchema = z.object({
  pickupCode: z.string().min(4),
  recipientPhone: z.string().min(6),
  recipientIdNumber: z.string().min(2),
});

router.post(
  "/payouts/:transferId/verify",
  asyncHandler(async (req, res) => {
    const agent = await getAgentProfile(req.user!.sub);
    const input = verifySchema.parse(req.body);

    const transfer = await prisma.transfer.findUnique({
      where: { id: req.params.transferId },
      include: { recipient: true },
    });
    if (!transfer) throw new NotFoundError("Transfer not found");

    if (transfer.agentId !== agent.id) {
      throw new ForbiddenError("This payout is not assigned to you");
    }
    if (transfer.status !== "READY_FOR_PAYOUT") {
      throw new AppError(`Transfer is not ready for payout (status: ${transfer.status})`);
    }
    if (transfer.pickupCodeExpiresAt && transfer.pickupCodeExpiresAt < new Date()) {
      await prisma.transfer.update({ where: { id: transfer.id }, data: { status: "EXPIRED" } });
      throw new AppError("Pickup code has expired. Ask sender/admin to reissue.");
    }
    if (transfer.pickupAttempts >= env.maxPickupAttempts) {
      throw new AppError("Maximum verification attempts exceeded. This transfer is now on hold.");
    }

    const phoneMatches = transfer.recipient.phone.replace(/\s+/g, "") === input.recipientPhone.replace(/\s+/g, "");
    const codeMatches = transfer.pickupCode === input.pickupCode;

    if (!phoneMatches || !codeMatches) {
      const attempts = transfer.pickupAttempts + 1;
      const hitLimit = attempts >= env.maxPickupAttempts;
      await prisma.transfer.update({
        where: { id: transfer.id },
        data: {
          pickupAttempts: attempts,
          status: hitLimit ? "ON_HOLD" : transfer.status,
          onHoldReason: hitLimit ? "Maximum pickup verification attempts exceeded" : undefined,
        },
      });
      await recordAudit({
        actorId: req.user!.sub,
        transferId: transfer.id,
        action: "PAYOUT_VERIFICATION_FAILED",
        details: { attempts },
      });
      throw new AppError("Pickup code or recipient phone number does not match", 422);
    }

    if (agent.floatBalance < transfer.receiveAmount) {
      throw new AppError("Insufficient agent float to complete this payout", 409);
    }

    const commission =
      agent.commissionFixed + (transfer.receiveAmount * agent.commissionPercent) / 100;

    const [, updatedTransfer] = await prisma.$transaction([
      prisma.agent.update({
        where: { id: agent.id },
        data: { floatBalance: { decrement: transfer.receiveAmount } },
      }),
      prisma.transfer.update({
        where: { id: transfer.id },
        data: { status: "PAID_OUT", paidOutAt: new Date() },
      }),
    ]);

    await recordAudit({
      actorId: req.user!.sub,
      transferId: transfer.id,
      action: "PAYOUT_COMPLETED",
      details: { recipientIdNumber: input.recipientIdNumber, commission },
    });

    res.json({ transfer: updatedTransfer, commissionEarned: commission });
  }),
);

router.get(
  "/float",
  asyncHandler(async (req, res) => {
    const agent = await getAgentProfile(req.user!.sub);
    const paidOutCount = await prisma.transfer.count({
      where: { agentId: agent.id, status: "PAID_OUT" },
    });
    res.json({
      floatBalance: agent.floatBalance,
      commissionFixed: agent.commissionFixed,
      commissionPercent: agent.commissionPercent,
      totalPayoutsCompleted: paidOutCount,
    });
  }),
);

export default router;
