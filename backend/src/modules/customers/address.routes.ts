import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { isInLaunchArea } from "../../lib/geo.js";
import { prisma } from "../../lib/prisma.js";
import { authenticate, requireRole } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";

export const addressRouter = Router();
addressRouter.use(authenticate, requireRole("CUSTOMER"));

const addressSchema = z.object({
  label: z.string().trim().min(1).max(30).default("Home"),
  line1: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().regex(/^\d{6}$/, "Pincode must be 6 digits"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  locationSource: z.enum(["GPS", "PIN_DROP", "SEARCH"]).default("PIN_DROP"),
  locationAccuracyM: z.number().int().min(0).max(100000).optional(),
});

addressRouter.get("/", async (req, res) => {
  const addresses = await prisma.address.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: "desc" },
  });
  res.json({ addresses });
});

addressRouter.post("/", async (req, res) => {
  const { locationAccuracyM, ...data } = addressSchema.parse(req.body);

  if (data.locationSource === "GPS" && (locationAccuracyM ?? 0) > 500) {
    throw new AppError(400, "Location is not accurate enough. Move the pin to your exact spot and confirm it");
  }
  if (!isInLaunchArea(data.latitude, data.longitude)) {
    throw new AppError(400, `We currently serve only ${env.LAUNCH_AREA_NAME}`);
  }
  const count = await prisma.address.count({ where: { userId: req.user!.id } });
  if (count >= 5) throw new AppError(400, "You can save up to 5 addresses");

  const address = await prisma.address.create({ data: { ...data, userId: req.user!.id } });
  res.status(201).json({ address });
});

addressRouter.delete("/:id", async (req, res) => {
  const id = z.string().uuid().parse(req.params.id);
  const used = await prisma.booking.count({ where: { addressId: id } });
  if (used > 0) throw new AppError(409, "This address is used by a booking and cannot be deleted");

  const result = await prisma.address.deleteMany({ where: { id, userId: req.user!.id } });
  if (result.count === 0) throw new AppError(404, "Address not found");
  res.json({ deleted: true });
});