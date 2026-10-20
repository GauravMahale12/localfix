import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { authenticate, requireRole } from "../../middleware/auth.js";
import {
  adminStatusSchema,
  chooseSchema,
  disputeSchema,
  resolveSchema,
  verifyOnlineSchema,
} from "./payment.schemas.js";
import * as payments from "./payment.service.js";

export const paymentRouter = Router();

const idParam = z.string().uuid();

paymentRouter.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later" },
  })
);

// Customer or provider of the booking: see the payment
paymentRouter.get("/bookings/:id", authenticate, async (req, res) => {
  res.json(await payments.getPayment(req.user!.id, idParam.parse(req.params.id)));
});

// Customer
paymentRouter.post("/bookings/:id/choose", authenticate, requireRole("CUSTOMER"), async (req, res) => {
  const { method } = chooseSchema.parse(req.body);
  res.json(await payments.chooseMethod(req.user!.id, idParam.parse(req.params.id), method));
});

paymentRouter.post("/bookings/:id/verify-online", authenticate, requireRole("CUSTOMER"), async (req, res) => {
  const input = verifyOnlineSchema.parse(req.body);
  res.json(await payments.verifyOnline(req.user!.id, idParam.parse(req.params.id), input));
});

paymentRouter.post("/bookings/:id/confirm", authenticate, requireRole("CUSTOMER"), async (req, res) => {
  res.json(await payments.confirmCash(req.user!.id, idParam.parse(req.params.id)));
});

paymentRouter.post("/bookings/:id/dispute", authenticate, requireRole("CUSTOMER"), async (req, res) => {
  const { reason } = disputeSchema.parse(req.body);
  res.json(await payments.disputeCash(req.user!.id, idParam.parse(req.params.id), reason));
});

// Provider
paymentRouter.post("/bookings/:id/cash-received", authenticate, requireRole("PROVIDER"), async (req, res) => {
  res.json(await payments.markCashReceived(req.user!.id, idParam.parse(req.params.id)));
});

// Admin
paymentRouter.get("/admin", authenticate, requireRole("ADMIN"), async (req, res) => {
  const { status } = adminStatusSchema.parse(req.query);
  res.json({ payments: await payments.listForAdmin(status) });
});

paymentRouter.post("/admin/:id/resolve", authenticate, requireRole("ADMIN"), async (req, res) => {
  const { outcome, note } = resolveSchema.parse(req.body);
  res.json(await payments.resolvePayment(req.user!.id, idParam.parse(req.params.id), outcome, note));
});