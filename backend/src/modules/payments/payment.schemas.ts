import { z } from "zod";

export const chooseSchema = z.object({ method: z.enum(["CASH", "ONLINE"]) });

export const verifyOnlineSchema = z.object({
  razorpay_order_id: z.string().min(5).max(100),
  razorpay_payment_id: z.string().min(5).max(100),
  razorpay_signature: z.string().min(10).max(200),
});

export const disputeSchema = z.object({ reason: z.string().trim().min(5).max(300) });

export const resolveSchema = z.object({
  outcome: z.enum(["PAID", "NOT_PAID"]),
  note: z.string().trim().min(5).max(300),
});

export const adminStatusSchema = z.object({
  status: z.enum(["DISPUTED", "AWAITING_CONFIRMATION"]).default("DISPUTED"),
});