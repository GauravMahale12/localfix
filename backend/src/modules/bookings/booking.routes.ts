import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { authenticate, requireRole } from "../../middleware/auth.js";
import {
  completeSchema,
  createBookingSchema,
  optionalReasonSchema,
  reasonSchema,
  statusFilterSchema,
} from "./booking.schemas.js";
import * as bookings from "./booking.service.js";

const idParam = z.string().uuid();

// ----- Customer: /api/bookings -----
export const customerBookingRouter = Router();
customerBookingRouter.use(authenticate, requireRole("CUSTOMER"));

const createLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many booking attempts, please try again later" },
});

customerBookingRouter.post("/", createLimiter, async (req, res) => {
  const input = createBookingSchema.parse(req.body);
  res.status(201).json({ booking: await bookings.createBooking(req.user!.id, input) });
});

customerBookingRouter.get("/", async (req, res) => {
  const { status } = statusFilterSchema.parse(req.query);
  res.json({ bookings: await bookings.listForCustomer(req.user!.id, status) });
});

customerBookingRouter.get("/:id", async (req, res) => {
  res.json({ booking: await bookings.getForCustomer(req.user!.id, idParam.parse(req.params.id)) });
});

customerBookingRouter.post("/:id/cancel", async (req, res) => {
  res.json({ booking: await bookings.cancelByCustomer(req.user!.id, idParam.parse(req.params.id)) });
});

// ----- Provider: /api/providers/me/bookings -----
export const providerBookingRouter = Router();
providerBookingRouter.use(authenticate, requireRole("PROVIDER"));

providerBookingRouter.get("/", async (req, res) => {
  const { status } = statusFilterSchema.parse(req.query);
  res.json({ bookings: await bookings.listForProvider(req.user!.id, status) });
});

providerBookingRouter.post("/:id/accept", async (req, res) => {
  res.json({ booking: await bookings.acceptBooking(req.user!.id, idParam.parse(req.params.id)) });
});

providerBookingRouter.post("/:id/reject", async (req, res) => {
  const { reason } = optionalReasonSchema.parse(req.body ?? {});
  res.json({ booking: await bookings.rejectBooking(req.user!.id, idParam.parse(req.params.id), reason) });
});

providerBookingRouter.post("/:id/start", async (req, res) => {
  res.json({ booking: await bookings.startBooking(req.user!.id, idParam.parse(req.params.id)) });
});

providerBookingRouter.post("/:id/complete", async (req, res) => {
  const { finalAmount } = completeSchema.parse(req.body);
  res.json({ booking: await bookings.completeBooking(req.user!.id, idParam.parse(req.params.id), finalAmount) });
});

providerBookingRouter.post("/:id/cancel", async (req, res) => {
  const { reason } = reasonSchema.parse(req.body);
  res.json({ booking: await bookings.cancelByProvider(req.user!.id, idParam.parse(req.params.id), reason) });
});