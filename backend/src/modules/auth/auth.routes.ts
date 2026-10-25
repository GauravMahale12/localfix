import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../../middleware/auth.js";
import { requestOtpSchema, verifyOtpSchema } from "./auth.schemas.js";
import * as authService from "./auth.service.js";

export const authRouter = Router();

const limiterOptions = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts, please try again later" },
};
const requestLimiter = rateLimit({ ...limiterOptions, limit: 10 });
const verifyLimiter = rateLimit({ ...limiterOptions, limit: 30 });

authRouter.post("/otp/request", requestLimiter, async (req, res) => {
  const { identifier } = requestOtpSchema.parse(req.body);
  res.json(await authService.sendLoginOtp(identifier));
});

authRouter.post("/otp/verify", verifyLimiter, async (req, res) => {
  const input = verifyOtpSchema.parse(req.body);
  const result = await authService.verifyLoginOtp(input);
  res.status(result.isNewUser ? 201 : 200).json(result);
});

authRouter.post("/admin/otp/request", requestLimiter, async (req, res) => {
  const { identifier } = requestOtpSchema.parse(req.body);
  res.json(await authService.sendAdminOtp(identifier));
});

authRouter.post("/admin/otp/verify", verifyLimiter, async (req, res) => {
  const { identifier, code } = verifyOtpSchema.parse(req.body);
  res.json(await authService.verifyAdminOtp(identifier, code));
});

authRouter.get("/me", authenticate, async (req, res) => {
  res.json({ user: await authService.getMe(req.user!.id) });
});