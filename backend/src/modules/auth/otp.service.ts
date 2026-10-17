import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { sendOtp } from "../../lib/notify.js";
import { AppError } from "../../middleware/errorHandler.js";

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

export type Channel = "EMAIL" | "SMS";

// Turns what the user typed into a clean email or 10-digit phone number
export function parseIdentifier(raw: string): { value: string; channel: Channel } {
  const input = raw.trim();

  if (input.includes("@")) {
    const email = input.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError(400, "Enter a valid email address");
    }
    return { value: email, channel: "EMAIL" };
  }

  let phone = input.replace(/[\s-]/g, "");
  if (phone.startsWith("+91")) phone = phone.slice(3);
  else if (phone.length === 12 && phone.startsWith("91")) phone = phone.slice(2);

  if (!/^[6-9]\d{9}$/.test(phone)) {
    throw new AppError(400, "Enter a valid 10-digit Indian mobile number");
  }
  return { value: phone, channel: "SMS" };
}

// OTPs are stored hashed, so a database leak does not reveal live codes
function hashCode(identifier: string, code: string) {
  return crypto.createHmac("sha256", env.JWT_SECRET).update(`${identifier}:${code}`).digest("hex");
}

export async function requestOtp(identifier: string, channel: Channel) {
  const recent = await prisma.otpCode.findFirst({
    where: { identifier, createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } },
  });
  if (recent) {
    throw new AppError(429, "Please wait a minute before requesting another code");
  }

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");

  await prisma.otpCode.create({
    data: {
      identifier,
      channel,
      codeHash: hashCode(identifier, code),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
  });

  await sendOtp(channel, identifier, code);
}

export async function verifyOtp(identifier: string, code: string) {
  const record = await prisma.otpCode.findFirst({
    where: { identifier, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!record) {
    throw new AppError(400, "Code expired or not requested. Please request a new one");
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    throw new AppError(429, "Too many wrong attempts. Please request a new code");
  }

  const expected = Buffer.from(record.codeHash, "hex");
  const actual = Buffer.from(hashCode(identifier, code), "hex");
  const matches = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!matches) {
    await prisma.otpCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError(400, "Incorrect code");
  }

  // Use-once: only one request can ever consume this code
  const consumed = await prisma.otpCode.updateMany({
    where: { id: record.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (consumed.count === 0) {
    throw new AppError(400, "This code was already used");
  }
}