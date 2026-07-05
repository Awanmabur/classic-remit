import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma";
import { asyncHandler } from "../../utils/asyncHandler";
import { requireAuth, requireRole } from "../../middleware/auth";
import { AppError, NotFoundError } from "../../utils/errors";
import { recordAudit } from "../../utils/audit";
import { releaseForPayout } from "../transfers/transferService";

const router = Router();

router.use(requireAuth, requireRole("ADMIN", "SUPER_ADMIN", "SUPPORT", "COMPLIANCE"));

// ---------- Overview ----------
router.get(
  "/overview",
  asyncHandler(async (_req, res) => {
    const [statusCounts, totalTransfers, totalRevenueAgg, pendingCompliance, agentsCount] =
      await Promise.all([
        prisma.transfer.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma.transfer.count(),
        prisma.transfer.aggregate({
          _sum: { totalFee: true },
          where: { status: { in: ["PAID", "READY_FOR_PAYOUT", "PAID_OUT"] } },
        }),
        prisma.complianceFlag.count({ where: { status: "PENDING" } }),
        prisma.agent.count({ where: { status: "ACTIVE" } }),
      ]);

    res.json({
      totalTransfers,
      statusCounts: statusCounts.map((s) => ({ status: s.status, count: s._count._all })),
      totalFeeRevenue: totalRevenueAgg._sum.totalFee || 0,
      pendingComplianceReviews: pendingCompliance,
      activeAgents: agentsCount,
    });
  }),
);

// ---------- Transfers ----------
router.get(
  "/transfers",
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const transfers = await prisma.transfer.findMany({
      where: status ? { status: status as never } : undefined,
      include: { recipient: true, sender: { select: { fullName: true, email: true } }, agent: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    res.json({ transfers });
  }),
);

router.post(
  "/transfers/:id/release",
  requireRole("ADMIN", "SUPER_ADMIN", "COMPLIANCE"),
  asyncHandler(async (req, res) => {
    const transfer = await prisma.transfer.findUnique({ where: { id: req.params.id } });
    if (!transfer) throw new NotFoundError("Transfer not found");
    if (transfer.status !== "ON_HOLD" && transfer.status !== "PAID") {
      throw new AppError(`Cannot release a transfer in status ${transfer.status}`);
    }
    await prisma.complianceFlag.updateMany({
      where: { transferId: transfer.id, status: "PENDING" },
      data: { status: "APPROVED", reviewedById: req.user!.sub, resolvedAt: new Date() },
    });
    const updated = await releaseForPayout(transfer.id);
    await recordAudit({ actorId: req.user!.sub, transferId: transfer.id, action: "ADMIN_RELEASED_TRANSFER" });
    res.json({ transfer: updated });
  }),
);

router.post(
  "/transfers/:id/refund",
  requireRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(async (req, res) => {
    const transfer = await prisma.transfer.findUnique({ where: { id: req.params.id } });
    if (!transfer) throw new NotFoundError("Transfer not found");
    if (["PAID_OUT", "REFUNDED", "CANCELLED"].includes(transfer.status)) {
      throw new AppError(`Cannot refund a transfer in status ${transfer.status}`);
    }
    const updated = await prisma.transfer.update({
      where: { id: transfer.id },
      data: { status: "REFUNDED" },
    });
    await recordAudit({ actorId: req.user!.sub, transferId: transfer.id, action: "ADMIN_REFUNDED_TRANSFER" });
    res.json({ transfer: updated });
  }),
);

// ---------- Users ----------
router.get(
  "/users",
  asyncHandler(async (req, res) => {
    const role = typeof req.query.role === "string" ? req.query.role : undefined;
    const users = await prisma.user.findMany({
      where: role ? { role: role as never } : undefined,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        kycStatus: true,
        isBlocked: true,
        createdAt: true,
      },
    });
    res.json({ users });
  }),
);

router.patch(
  "/users/:id/block",
  requireRole("ADMIN", "SUPER_ADMIN", "COMPLIANCE"),
  asyncHandler(async (req, res) => {
    const { isBlocked } = z.object({ isBlocked: z.boolean() }).parse(req.body);
    const user = await prisma.user.update({ where: { id: req.params.id }, data: { isBlocked } });
    await recordAudit({
      actorId: req.user!.sub,
      action: isBlocked ? "USER_BLOCKED" : "USER_UNBLOCKED",
      details: { userId: user.id },
    });
    res.json({ user: { id: user.id, isBlocked: user.isBlocked } });
  }),
);

router.patch(
  "/users/:id/kyc",
  requireRole("ADMIN", "SUPER_ADMIN", "COMPLIANCE"),
  asyncHandler(async (req, res) => {
    const { kycStatus } = z
      .object({ kycStatus: z.enum(["UNVERIFIED", "PENDING", "VERIFIED", "REJECTED"]) })
      .parse(req.body);
    const user = await prisma.user.update({ where: { id: req.params.id }, data: { kycStatus } });
    await recordAudit({
      actorId: req.user!.sub,
      action: "USER_KYC_UPDATED",
      details: { userId: user.id, kycStatus },
    });
    res.json({ user: { id: user.id, kycStatus: user.kycStatus } });
  }),
);

router.patch(
  "/users/:id/role",
  requireRole("SUPER_ADMIN"),
  asyncHandler(async (req, res) => {
    const { role } = z
      .object({ role: z.enum(["SENDER", "AGENT", "ADMIN", "SUPER_ADMIN", "SUPPORT", "COMPLIANCE"]) })
      .parse(req.body);
    const user = await prisma.user.update({ where: { id: req.params.id }, data: { role } });
    await recordAudit({ actorId: req.user!.sub, action: "USER_ROLE_CHANGED", details: { userId: user.id, role } });
    res.json({ user: { id: user.id, role: user.role } });
  }),
);

// ---------- Agents ----------
router.get(
  "/agents",
  asyncHandler(async (_req, res) => {
    const agents = await prisma.agent.findMany({
      include: { user: { select: { fullName: true, email: true, phone: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ agents });
  }),
);

const createAgentSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().optional(),
  branchName: z.string().min(2),
  country: z.string().min(2),
  city: z.string().min(1),
  hours: z.string().optional(),
  floatBalance: z.coerce.number().min(0).default(0),
  commissionFixed: z.coerce.number().min(0).default(0),
  commissionPercent: z.coerce.number().min(0).default(0),
});

router.post(
  "/agents",
  requireRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(async (req, res) => {
    const input = createAgentSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new AppError("A user with this email already exists", 409);

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: "AGENT",
        kycStatus: "VERIFIED",
      },
    });

    const agent = await prisma.agent.create({
      data: {
        userId: user.id,
        branchName: input.branchName,
        country: input.country,
        city: input.city,
        hours: input.hours,
        floatBalance: input.floatBalance,
        commissionFixed: input.commissionFixed,
        commissionPercent: input.commissionPercent,
        status: "ACTIVE",
      },
    });

    await recordAudit({ actorId: req.user!.sub, action: "AGENT_CREATED", details: { agentId: agent.id } });
    res.status(201).json({ agent });
  }),
);

const updateAgentSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED", "PENDING"]).optional(),
  commissionFixed: z.coerce.number().min(0).optional(),
  commissionPercent: z.coerce.number().min(0).optional(),
  branchName: z.string().min(2).optional(),
  city: z.string().min(1).optional(),
  hours: z.string().optional(),
});

router.patch(
  "/agents/:id",
  requireRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(async (req, res) => {
    const input = updateAgentSchema.parse(req.body);
    const agent = await prisma.agent.update({ where: { id: req.params.id }, data: input });
    await recordAudit({ actorId: req.user!.sub, action: "AGENT_UPDATED", details: { agentId: agent.id, input } });
    res.json({ agent });
  }),
);

router.post(
  "/agents/:id/float-topup",
  requireRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(async (req, res) => {
    const { amount } = z.object({ amount: z.coerce.number().positive() }).parse(req.body);
    const agent = await prisma.agent.update({
      where: { id: req.params.id },
      data: { floatBalance: { increment: amount } },
    });
    await recordAudit({
      actorId: req.user!.sub,
      action: "AGENT_FLOAT_TOPUP",
      details: { agentId: agent.id, amount },
    });
    res.json({ agent });
  }),
);

// ---------- Countries ----------
router.get(
  "/countries",
  asyncHandler(async (_req, res) => {
    res.json({ countries: await prisma.country.findMany({ orderBy: { name: "asc" } }) });
  }),
);

const countrySchema = z.object({
  code: z.string().min(2),
  name: z.string().min(2),
  currency: z.string().length(3),
  isSendSide: z.boolean().optional(),
  isReceiveSide: z.boolean().optional(),
  active: z.boolean().optional(),
});

router.put(
  "/countries/:code",
  requireRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(async (req, res) => {
    const input = countrySchema.parse({ ...req.body, code: req.params.code });
    const country = await prisma.country.upsert({
      where: { code: input.code },
      create: input,
      update: input,
    });
    await recordAudit({ actorId: req.user!.sub, action: "COUNTRY_UPSERTED", details: input });
    res.json({ country });
  }),
);

// ---------- Exchange rates ----------
router.get(
  "/rates",
  asyncHandler(async (_req, res) => {
    res.json({ rates: await prisma.exchangeRate.findMany() });
  }),
);

const rateSchema = z.object({
  fromCurrency: z.string().length(3),
  toCurrency: z.string().length(3),
  rate: z.coerce.number().positive(),
  marginPercent: z.coerce.number().min(0).max(100).default(0),
});

router.put(
  "/rates",
  requireRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(async (req, res) => {
    const input = rateSchema.parse(req.body);
    const rate = await prisma.exchangeRate.upsert({
      where: { fromCurrency_toCurrency: { fromCurrency: input.fromCurrency, toCurrency: input.toCurrency } },
      create: input,
      update: input,
    });
    await recordAudit({ actorId: req.user!.sub, action: "RATE_UPDATED", details: input });
    res.json({ rate });
  }),
);

// ---------- Fees ----------
router.get(
  "/fees",
  asyncHandler(async (_req, res) => {
    res.json({ fees: await prisma.feeConfig.findMany() });
  }),
);

const feeSchema = z.object({
  receiveCountry: z.string().min(2),
  fixedFee: z.coerce.number().min(0),
  percentFee: z.coerce.number().min(0),
  minAmount: z.coerce.number().min(0),
  maxAmount: z.coerce.number().positive(),
  active: z.boolean().optional(),
});

router.put(
  "/fees",
  requireRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(async (req, res) => {
    const input = feeSchema.parse(req.body);
    const fee = await prisma.feeConfig.upsert({
      where: { receiveCountry: input.receiveCountry },
      create: input,
      update: input,
    });
    await recordAudit({ actorId: req.user!.sub, action: "FEE_UPDATED", details: input });
    res.json({ fee });
  }),
);

// ---------- Compliance ----------
router.get(
  "/compliance",
  requireRole("ADMIN", "SUPER_ADMIN", "COMPLIANCE"),
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === "string" ? req.query.status : "PENDING";
    const flags = await prisma.complianceFlag.findMany({
      where: { status },
      include: {
        transfer: { include: { sender: true, recipient: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ flags });
  }),
);

const resolveSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  notes: z.string().optional(),
});

router.post(
  "/compliance/:id/resolve",
  requireRole("ADMIN", "SUPER_ADMIN", "COMPLIANCE"),
  asyncHandler(async (req, res) => {
    const input = resolveSchema.parse(req.body);
    const flag = await prisma.complianceFlag.findUnique({ where: { id: req.params.id } });
    if (!flag) throw new NotFoundError("Compliance flag not found");

    const updatedFlag = await prisma.complianceFlag.update({
      where: { id: flag.id },
      data: {
        status: input.decision === "APPROVE" ? "APPROVED" : "REJECTED",
        notes: input.notes,
        reviewedById: req.user!.sub,
        resolvedAt: new Date(),
      },
    });

    if (input.decision === "APPROVE") {
      await releaseForPayout(flag.transferId);
    } else {
      await prisma.transfer.update({ where: { id: flag.transferId }, data: { status: "CANCELLED" } });
    }

    await recordAudit({
      actorId: req.user!.sub,
      transferId: flag.transferId,
      action: `COMPLIANCE_${input.decision}D`,
      details: { flagId: flag.id },
    });

    res.json({ flag: updatedFlag });
  }),
);

// ---------- Audit logs ----------
router.get(
  "/audit-logs",
  requireRole("ADMIN", "SUPER_ADMIN", "COMPLIANCE"),
  asyncHandler(async (req, res) => {
    const transferId = typeof req.query.transferId === "string" ? req.query.transferId : undefined;
    const logs = await prisma.auditLog.findMany({
      where: transferId ? { transferId } : undefined,
      include: { actor: { select: { fullName: true, email: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 300,
    });
    res.json({ logs });
  }),
);

// ---------- SMS logs ----------
router.get(
  "/sms-logs",
  asyncHandler(async (req, res) => {
    const transferId = typeof req.query.transferId === "string" ? req.query.transferId : undefined;
    const logs = await prisma.smsLog.findMany({
      where: transferId ? { transferId } : undefined,
      orderBy: { createdAt: "desc" },
      take: 300,
    });
    res.json({ logs });
  }),
);

router.post(
  "/sms-logs/:transferId/resend",
  requireRole("ADMIN", "SUPER_ADMIN", "SUPPORT"),
  asyncHandler(async (req, res) => {
    const transfer = await prisma.transfer.findUnique({
      where: { id: req.params.transferId },
      include: { recipient: true, agent: true },
    });
    if (!transfer) throw new NotFoundError("Transfer not found");
    if (transfer.status !== "READY_FOR_PAYOUT" || !transfer.pickupCode || !transfer.agent) {
      throw new AppError("Transfer is not in a state that has an active pickup code");
    }
    const { buildPickupSms, sendSms } = await import("../sms/smsService");
    const message = buildPickupSms({
      reference: transfer.reference,
      receiveAmount: transfer.receiveAmount,
      receiveCurrency: transfer.receiveCurrency,
      pickupCode: transfer.pickupCode,
      agentBranch: transfer.agent.branchName,
      agentCity: transfer.agent.city,
      expiresAt: transfer.pickupCodeExpiresAt || new Date(),
    });
    await sendSms({ phone: transfer.recipient.phone, message, transferId: transfer.id });
    await recordAudit({ actorId: req.user!.sub, transferId: transfer.id, action: "SMS_RESENT_BY_ADMIN" });
    res.json({ success: true });
  }),
);

// ---------- Reports ----------
router.get(
  "/reports/summary",
  asyncHandler(async (_req, res) => {
    const [byCountry, byStatus, feeAgg, agentCommissionTransfers] = await Promise.all([
      prisma.transfer.groupBy({ by: ["receiveCurrency"], _count: { _all: true }, _sum: { receiveAmount: true } }),
      prisma.transfer.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.transfer.aggregate({ _sum: { totalFee: true, sendAmount: true } }),
      prisma.transfer.findMany({
        where: { status: "PAID_OUT" },
        include: { agent: true },
      }),
    ]);

    const totalCommission = agentCommissionTransfers.reduce((sum, t) => {
      if (!t.agent) return sum;
      return sum + t.agent.commissionFixed + (t.receiveAmount * t.agent.commissionPercent) / 100;
    }, 0);

    res.json({
      volumeByCountry: byCountry.map((c) => ({
        currency: c.receiveCurrency,
        count: c._count._all,
        totalReceiveAmount: c._sum.receiveAmount || 0,
      })),
      countByStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })),
      totalFeeRevenue: feeAgg._sum.totalFee || 0,
      totalSendVolume: feeAgg._sum.sendAmount || 0,
      totalAgentCommission: totalCommission,
      netRevenue: (feeAgg._sum.totalFee || 0) - totalCommission,
    });
  }),
);

export default router;
