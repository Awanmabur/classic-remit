import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../utils/asyncHandler";
import { requireAuth, requireRole } from "../../middleware/auth";
import { getTransferOrThrow, assertTransferOwnedBySender } from "../transfers/transferService";
import { reconcileTransferStatus, confirmMockPayment } from "./paymentService";

const router = Router();

// Pesapal redirects the browser here after checkout (GET with OrderTrackingId & OrderMerchantReference).
router.get(
  "/pesapal/callback",
  asyncHandler(async (req, res) => {
    const orderTrackingId = String(req.query.OrderTrackingId || req.query.orderTrackingId || "");
    if (!orderTrackingId) {
      res.status(400).json({ error: "Missing OrderTrackingId" });
      return;
    }
    const transfer = await reconcileTransferStatus(orderTrackingId);
    res.json({ transfer });
  }),
);

// Pesapal server-to-server IPN notification (GET by default with query params).
router.get(
  "/pesapal/ipn",
  asyncHandler(async (req, res) => {
    const orderTrackingId = String(req.query.OrderTrackingId || req.query.orderTrackingId || "");
    if (!orderTrackingId) {
      res.status(400).json({ error: "Missing OrderTrackingId" });
      return;
    }
    await reconcileTransferStatus(orderTrackingId);
    res.status(200).json({
      orderNotificationType: "IPNCHANGE",
      orderTrackingId,
      status: 200,
    });
  }),
);

router.post(
  "/pesapal/ipn",
  asyncHandler(async (req, res) => {
    const orderTrackingId = String(req.body.OrderTrackingId || req.body.orderTrackingId || "");
    if (orderTrackingId) {
      await reconcileTransferStatus(orderTrackingId);
    }
    res.status(200).json({ status: 200 });
  }),
);

router.use(requireAuth);

router.get(
  "/status/:transferId",
  asyncHandler(async (req, res) => {
    const transfer = await getTransferOrThrow(req.params.transferId);
    if (req.user!.role === "SENDER") {
      assertTransferOwnedBySender(transfer, req.user!.sub);
    }
    if (transfer.pesapalOrderTrackingId && !transfer.pesapalOrderTrackingId.startsWith("MOCK-")) {
      const updated = await reconcileTransferStatus(transfer.pesapalOrderTrackingId);
      res.json({ transfer: updated });
      return;
    }
    res.json({ transfer });
  }),
);

const mockSchema = z.object({ outcome: z.enum(["success", "failure"]) });

router.post(
  "/mock/:transferId/confirm",
  requireRole("SENDER"),
  asyncHandler(async (req, res) => {
    const transfer = await getTransferOrThrow(req.params.transferId);
    assertTransferOwnedBySender(transfer, req.user!.sub);
    const { outcome } = mockSchema.parse(req.body);
    const updated = await confirmMockPayment(req.params.transferId, outcome);
    res.json({ transfer: updated });
  }),
);

export default router;
