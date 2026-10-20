import crypto from "node:crypto";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errorHandler.js";

// Creates a payment order on Razorpay's server. The amount is in rupees here.
export async function createRazorpayOrder(amountRupees: number, receipt: string) {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new AppError(503, "Online payments are not set up yet. Please pay by cash");
  }
  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64");

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
    body: JSON.stringify({
      amount: Math.round(amountRupees * 100), // Razorpay counts in paise
      currency: "INR",
      receipt,
    }),
  });

  if (!res.ok) {
    console.error("Razorpay order failed:", res.status, await res.text());
    throw new AppError(502, "Could not start the online payment. Please try again");
  }

  const order = (await res.json()) as { id: string; amount: number; currency: string };
  return { orderId: order.id, amountPaise: order.amount, currency: order.currency, keyId: env.RAZORPAY_KEY_ID };
}

// Razorpay signs "order_id|payment_id" with your secret key. We recompute it and compare.
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  if (!env.RAZORPAY_KEY_SECRET) return false;
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}