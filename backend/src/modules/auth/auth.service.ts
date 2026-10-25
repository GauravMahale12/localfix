import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middleware/errorHandler.js";
import type { VerifyOtpInput } from "./auth.schemas.js";
import { parseIdentifier, requestOtp, verifyOtp } from "./otp.service.js";

const publicFields = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  createdAt: true,
} as const;

function signToken(user: { id: string; role: string }) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: "7d",
  });
}

function findByIdentifier(value: string, channel: "EMAIL" | "SMS") {
  return prisma.user.findUnique({
    where: channel === "EMAIL" ? { email: value } : { phone: value },
  });
}

export async function sendLoginOtp(rawIdentifier: string) {
  const { value, channel } = parseIdentifier(rawIdentifier);
  await requestOtp(value, channel);
  const existing = await findByIdentifier(value, channel);
  // The app uses this to decide whether to ask for a name and role
  return { sent: true, isNewUser: !existing };
}

export async function verifyLoginOtp(input: VerifyOtpInput) {
  const { value, channel } = parseIdentifier(input.identifier);

  const existing = await findByIdentifier(value, channel);
  // Ask for the name BEFORE using up the OTP, so a new user can retry
  if (!existing && !input.name) {
    throw new AppError(400, "Name is required to create a new account");
  }

  await verifyOtp(value, input.code);

  if (existing) {
    if (!existing.isActive) throw new AppError(403, "This account has been suspended");
    const user = {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      phone: existing.phone,
      role: existing.role,
      createdAt: existing.createdAt,
    };
    return { user, token: signToken(user), isNewUser: false };
  }

  const user = await prisma.user.create({
    data: {
      name: input.name!,
      role: input.role ?? "CUSTOMER",
      ...(channel === "EMAIL" ? { email: value } : { phone: value }),
    },
    select: publicFields,
  });
  return { user, token: signToken(user), isNewUser: true };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicFields });
  if (!user) throw new AppError(404, "User not found");
  return user;
}

// ---------- Admin-only login ----------

export async function sendAdminOtp(rawIdentifier: string) {
  const { value, channel } = parseIdentifier(rawIdentifier);
  const user = await findByIdentifier(value, channel);

  // Same answer for admins and everyone else, so this cannot be used to find out who is an admin
  if (user && user.role === "ADMIN" && user.isActive) {
    try {
      await requestOtp(value, channel);
    } catch (e) {
      // A recent code already exists: that is fine, and we must not reveal it
      if (!(e instanceof AppError && e.status === 429)) throw e;
    }
  }
  return { sent: true };
}

export async function verifyAdminOtp(rawIdentifier: string, code: string) {
  const { value, channel } = parseIdentifier(rawIdentifier);
  const user = await findByIdentifier(value, channel);

  if (!user || user.role !== "ADMIN" || !user.isActive) {
    throw new AppError(400, "Incorrect or expired code");
  }
  await verifyOtp(value, code);

  const safe = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
  return { user: safe, token: signToken(user) };
}