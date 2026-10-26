import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errorHandler.js";

const APP_NAME = "LocalFix"; 

const smtp =
  env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      })
    : null;

// Sends over HTTPS, so it works on hosts that block the usual email ports
async function sendWithBrevo(to: string, subject: string, text: string) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY as string,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: env.MAIL_FROM_NAME, email: env.MAIL_FROM_EMAIL },
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
  });

  if (!res.ok) {
    console.error("Brevo send failed:", res.status, await res.text());
    throw new AppError(502, "We could not send the code right now. Please try again in a minute");
  }
}

export async function sendOtp(channel: "EMAIL" | "SMS", to: string, code: string) {
  const subject = `Your ${APP_NAME} verification code`;
  const text = `Your ${APP_NAME} verification code is ${code}. It is valid for 5 minutes. Do not share it with anyone.`;

  if (channel === "EMAIL") {
    if (env.BREVO_API_KEY && env.MAIL_FROM_EMAIL) {
      await sendWithBrevo(to, subject, text);
      return;
    }
    if (smtp) {
      await smtp.sendMail({ from: env.MAIL_FROM ?? env.SMTP_USER, to, subject, text });
      return;
    }
  }

  if (env.NODE_ENV === "production") {
    if (channel === "SMS") throw new AppError(400, "Mobile codes are not available yet. Please use your email");
    throw new AppError(503, "Email sending is not set up on the server");
  }

  // Development: print the code in the terminal instead of sending it
  console.log(`\n[DEV OTP] ${channel} to ${to}: ${code}\n`);
}