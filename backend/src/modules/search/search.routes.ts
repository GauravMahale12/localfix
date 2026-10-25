import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { env } from "../../config/env.js";
import { isInLaunchArea } from "../../lib/geo.js";
import { AppError } from "../../middleware/errorHandler.js";
import { getProviderPublic, getProviderSlots, searchProviders } from "./search.service.js";

export const searchRouter = Router();

searchRouter.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please slow down" },
  })
);

const searchQuery = z.object({
  service: z.string().trim().min(1).max(60),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  sort: z.enum(["best", "distance", "price", "rating"]).default("best"),
});



searchRouter.get("/providers", async (req, res) => {
  const q = searchQuery.parse(req.query);
  if (!isInLaunchArea(q.lat, q.lng)) {
    throw new AppError(400, `We currently serve only ${env.LAUNCH_AREA_NAME}`);
  }
  res.json(await searchProviders({ serviceSlug: q.service, lat: q.lat, lng: q.lng, sort: q.sort }));
});

searchRouter.get("/providers/:id", async (req, res) => {
  const id = z.string().uuid().parse(req.params.id);
  const { service } = z.object({ service: z.string().trim().min(1).max(60) }).parse(req.query);
  res.json(await getProviderPublic(id, service));
});

searchRouter.get("/providers/:id/slots", async (req, res) => {
  const id = z.string().uuid().parse(req.params.id);
  const { service } = z.object({ service: z.string().trim().min(1).max(60) }).parse(req.query);
  res.json(await getProviderSlots(id, service));
});