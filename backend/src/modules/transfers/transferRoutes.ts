import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { asyncHandler } from "../../utils/asyncHandler";
import { requireAuth, requireRole } from "../../middleware/auth";
import { buildQuote } from "./quote";
import {
  createTransfer,
  getTransferOrThrow,
  listSenderTransfers,
  assertTransferOwnedBySender,
} from "./transferService";
import { initiateTransferPayment } from "../payments/paymentService";

const router = Router();

const quoteSchema = z.object({
  sendAmount: z.coerce.number().positive(),
  sendCurrency: z.string().length(3),
  receiveCurrency: z.string().length(3),
  receiveCountryCode: z.string().min(2),
});

router.get(
  "/quote",
  asyncHandler(async (req, res) => {
    const input = quoteSchema.parse(req.query);
    const quote = await buildQuote(input);
    res.json({ quote });
  }),
);

router.get(
  "/countries",
  asyncHandler(async (_req, res) => {
    const countries = await prisma.country.findMany({ where: { active: true } });
    res.json({ countries });
  }),
);

router.get(
  "/rates-board",
  asyncHandler(async (_req, res) => {
    const rates = await prisma.exchangeRate.findMany({ where: { fromCurrency: "USD" } });
    const fees = await prisma.feeConfig.findMany();
    res.json({
      rates: rates.map((r) => ({ toCurrency: r.toCurrency, rate: r.rate })),
      fees: fees.map((f) => ({
        receiveCountry: f.receiveCountry,
        fixedFee: f.fixedFee,
        percentFee: f.percentFee,
      })),
    });
  }),
);

router.get(
  "/agent-locations",
  asyncHandler(async (_req, res) => {
    const agents = await prisma.agent.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, branchName: true, country: true, city: true, hours: true, status: true },
    });
    res.json({ agents });
  }),
);

router.use(requireAuth);

const createTransferSchema = z.object({
  sendAmount: z.coerce.number().positive(),
  sendCurrency: z.string().length(3),
  receiveCurrency: z.string().length(3),
  receiveCountryCode: z.string().min(2),
  purpose: z.string().optional(),
  recipient: z.object({
    id: z.string().optional(),
    fullName: z.string().min(2),
    phone: z.string().min(6),
    city: z.string().min(1),
    relationship: z.string().optional(),
  }),
});

router.post(
  "/",
  requireRole("SENDER"),
  asyncHandler(async (req, res) => {
    const input = createTransferSchema.parse(req.body);
    const transfer = await createTransfer({ ...input, senderId: req.user!.sub });
    res.status(201).json({ transfer });
  }),
);

router.get(
  "/",
  requireRole("SENDER"),
  asyncHandler(async (req, res) => {
    const transfers = await listSenderTransfers(req.user!.sub);
    res.json({ transfers });
  }),
);

router.get(
  "/recipients",
  requireRole("SENDER"),
  asyncHandler(async (req, res) => {
    const recipients = await prisma.recipient.findMany({
      where: { senderId: req.user!.sub },
      orderBy: { createdAt: "desc" },
    });
    res.json({ recipients });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const transfer = await getTransferOrThrow(req.params.id);
    if (req.user!.role === "SENDER") {
      assertTransferOwnedBySender(transfer, req.user!.sub);
    }
    res.json({ transfer });
  }),
);

router.post(
  "/:id/pay",
  requireRole("SENDER"),
  asyncHandler(async (req, res) => {
    const transfer = await getTransferOrThrow(req.params.id);
    assertTransferOwnedBySender(transfer, req.user!.sub);
    const result = await initiateTransferPayment(transfer.id);
    res.json(result);
  }),
);

export default router;
