import { z } from "zod";

const identifier = z.string().trim().min(3).max(100);

export const requestOtpSchema = z.object({ identifier });

export const verifyOtpSchema = z.object({
  identifier,
  code: z.string().regex(/^\d{6}$/, "Code must be 6 digits"),
  // Only used when creating a new account
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(["CUSTOMER", "PROVIDER"]).optional(), // ADMIN can never be self-assigned
});

export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;