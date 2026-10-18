import { z } from "zod";

export const createBookingSchema = z.object({
  providerId: z.string().uuid(),
  service: z.string().trim().min(1).max(60), // service slug, e.g. "electrician"
  addressId: z.string().uuid(),
  startTime: z.string().datetime({ offset: true }), // one of the slot times from the slots API
  notes: z.string().trim().max(300).optional(),
});

export const statusFilterSchema = z.object({
  status: z
    .enum(["PENDING", "ACCEPTED", "REJECTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"])
    .optional(),
});

export const reasonSchema = z.object({ reason: z.string().trim().min(5).max(300) });
export const optionalReasonSchema = z.object({ reason: z.string().trim().min(3).max(300).optional() });
export const completeSchema = z.object({ finalAmount: z.number().positive().max(200000) });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;