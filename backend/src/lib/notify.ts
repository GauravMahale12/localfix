import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const mailer =
  env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      })
    : null;

export async function sendOtp(channel: "EMAIL" | "SMS", to: string, code: string) {
  const text = `Your Local Service provider's verification code is ${code}. It is valid for 5 minutes. Do not share it with anyone.`;

  if (channel === "EMAIL" && mailer) {
    const info = await mailer.sendMail({
      from: env.MAIL_FROM ?? env.SMTP_USER,
      to,
      subject: "Your Local Service Provider's verification code",
      text,
    });
    console.log("[MAIL] accepted:", info.accepted, "rejected:", info.rejected);
    return;
  }

  // TODO: when you have an SMS provider (MSG91, Twilio...), send it here for channel === "SMS"

  if (env.NODE_ENV === "production") {
    throw new Error(`No ${channel} provider configured`);
  }
  // Development: print the OTP in the terminal instead of sending it
  console.log(`\n[DEV OTP] ${channel} to ${to}: ${code}\n`);
}