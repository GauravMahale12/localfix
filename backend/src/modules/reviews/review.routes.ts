import { Router } from "express";
import { z } from "zod";
import { authenticate, requireRole } from "../../middleware/auth.js";
import * as reviews from "./review.service.js";

export const reviewRouter = Router();

const createSchema = z.object({
  bookingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});

// Customer: review a completed job (once)
reviewRouter.post("/", authenticate, requireRole("CUSTOMER"), async (req, res) => {
  const input = createSchema.parse(req.body);
  res.status(201).json({ review: await reviews.createReview(req.user!.id, input) });
});

// Public: reviews of a provider
reviewRouter.get("/provider/:id", async (req, res) => {
  const id = z.string().uuid().parse(req.params.id);
  res.json({ reviews: await reviews.listProviderReviews(id) });
});