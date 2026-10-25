import type { Payment, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { createRazorpayOrder, verifyCheckoutSignature } from "../../lib/razorpay.js";
import { AppError } from "../../middleware/errorHandler.js";

const STALE_MS = 48 * 60 * 60 * 1000; // an unanswered cash confirmation can be settled by an Admin after 48 hours

function view(p: Payment) {
  return {
    id: p.id,
    bookingId: p.bookingId,
    amount: Number(p.amount),
    method: p.method,
    status: p.status,
    cashMarkedAt: p.cashMarkedAt,
    paidAt: p.paidAt,
    disputeReason: p.disputeReason,
    resolvedNote: p.resolvedNote,
    updatedAt: p.updatedAt,
  };
}

async function customerBooking(customerId: string, bookingId: string) {
  const b = await prisma.booking.findFirst({
    where: { id: bookingId, customerId },
    select: { id: true, status: true, finalAmount: true, payment: true },
  });
  if (!b) throw new AppError(404, "Booking not found");
  return b;
}

async function loadPayment(paymentId: string) {
  return prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
}

export async function getPayment(userId: string, bookingId: string) {
  const b = await prisma.booking.findFirst({
    where: { id: bookingId, OR: [{ customerId: userId }, { provider: { userId } }] },
    select: { status: true, finalAmount: true, payment: true },
  });
  if (!b) throw new AppError(404, "Booking not found");
  return {
    bookingStatus: b.status,
    finalAmount: b.finalAmount === null ? null : Number(b.finalAmount),
    payment: b.payment ? view(b.payment) : null,
  };
}

// Customer picks how to pay (only after the job is completed)
export async function chooseMethod(customerId: string, bookingId: string, method: "CASH" | "ONLINE") {
  const b = await customerBooking(customerId, bookingId);
  if (b.status !== "COMPLETED" || b.finalAmount === null) {
    throw new AppError(409, "Payment opens after the job is completed");
  }
  if (b.payment && b.payment.status !== "PENDING" && b.payment.status !== "FAILED") {
    throw new AppError(409, `This payment is already ${b.payment.status}`);
  }

  const amount = b.finalAmount;
  const reset = { cashMarkedAt: null, disputeReason: null, paidAt: null };

  if (method === "CASH") {
    const payment = await prisma.payment.upsert({
      where: { bookingId },
      create: { bookingId, amount, method: "CASH", status: "PENDING" },
      update: { amount, method: "CASH", status: "PENDING", razorpayOrderId: null, ...reset },
    });
    return { payment: view(payment) };
  }

  const order = await createRazorpayOrder(Number(amount), bookingId);
  const payment = await prisma.payment.upsert({
    where: { bookingId },
    create: { bookingId, amount, method: "ONLINE", status: "PENDING", razorpayOrderId: order.orderId },
    update: { amount, method: "ONLINE", status: "PENDING", razorpayOrderId: order.orderId, ...reset },
  });
  return {
    payment: view(payment),
    checkout: {
      orderId: order.orderId,
      amountPaise: order.amountPaise,
      currency: order.currency,
      keyId: order.keyId,
    },
  };
}

// Online: the payment counts only after the signature is verified on the server
export async function verifyOnline(
  customerId: string,
  bookingId: string,
  input: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
) {
  const b = await customerBooking(customerId, bookingId);
  const payment = b.payment;
  if (!payment || payment.method !== "ONLINE") throw new AppError(400, "No online payment was started for this booking");
  if (payment.status === "PAID") return { payment: view(payment) };
  if (payment.status !== "PENDING" && payment.status !== "FAILED") {
    throw new AppError(409, `This payment is already ${payment.status}`);
  }
  if (payment.razorpayOrderId !== input.razorpay_order_id) {
    throw new AppError(400, "This payment does not match the current order");
  }
  if (!verifyCheckoutSignature(input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) {
    throw new AppError(400, "Payment verification failed");
  }

  await prisma.payment.updateMany({
    where: { id: payment.id, status: { in: ["PENDING", "FAILED"] } },
    data: { status: "PAID", razorpayPaymentId: input.razorpay_payment_id, paidAt: new Date() },
  });
  return { payment: view(await loadPayment(payment.id)) };
}

// Cash step 1: the provider says the cash was received
export async function markCashReceived(providerUserId: string, bookingId: string) {
  const provider = await prisma.providerProfile.findUnique({ where: { userId: providerUserId }, select: { id: true } });
  if (!provider) throw new AppError(404, "Provider profile not found");

  const b = await prisma.booking.findFirst({
    where: { id: bookingId, providerId: provider.id },
    select: { payment: true },
  });
  if (!b) throw new AppError(404, "Booking not found");
  if (!b.payment) throw new AppError(409, "The customer has not chosen a payment method yet");
  if (b.payment.method !== "CASH" || b.payment.status !== "PENDING") {
    throw new AppError(409, `This payment is ${b.payment.method} / ${b.payment.status}, so this action is not allowed`);
  }

  await prisma.payment.updateMany({
    where: { id: b.payment.id, method: "CASH", status: "PENDING" },
    data: { status: "AWAITING_CONFIRMATION", cashMarkedAt: new Date() },
  });
  return { payment: view(await loadPayment(b.payment.id)) };
}

async function awaitingCash(customerId: string, bookingId: string) {
  const b = await customerBooking(customerId, bookingId);
  if (!b.payment || b.payment.method !== "CASH" || b.payment.status !== "AWAITING_CONFIRMATION") {
    throw new AppError(409, "There is no cash payment waiting for your confirmation");
  }
  return b.payment;
}

// Cash step 2a: the customer confirms they paid
export async function confirmCash(customerId: string, bookingId: string) {
  const p = await awaitingCash(customerId, bookingId);
  await prisma.payment.updateMany({
    where: { id: p.id, status: "AWAITING_CONFIRMATION" },
    data: { status: "PAID", paidAt: new Date() },
  });
  return { payment: view(await loadPayment(p.id)) };
}

// Cash step 2b: the customer says they did not pay -> an Admin decides
export async function disputeCash(customerId: string, bookingId: string, reason: string) {
  const p = await awaitingCash(customerId, bookingId);
  await prisma.payment.updateMany({
    where: { id: p.id, status: "AWAITING_CONFIRMATION" },
    data: { status: "DISPUTED", disputeReason: reason },
  });
  return { payment: view(await loadPayment(p.id)) };
}

// ---------- Admin ----------

export async function listForAdmin(status: "DISPUTED" | "AWAITING_CONFIRMATION") {
  const where: Prisma.PaymentWhereInput =
    status === "DISPUTED"
      ? { status: "DISPUTED" }
      : { status: "AWAITING_CONFIRMATION", cashMarkedAt: { lt: new Date(Date.now() - STALE_MS) } };

  const rows = await prisma.payment.findMany({
    where,
    orderBy: { updatedAt: "asc" },
    take: 100,
    select: {
      id: true,
      amount: true,
      status: true,
      method: true,
      cashMarkedAt: true,
      disputeReason: true,
      booking: {
        select: {
          id: true,
          service: { select: { name: true } },
          customer: { select: { name: true, email: true, phone: true } },
          provider: { select: { user: { select: { name: true } } } },
        },
      },
    },
  });
  return rows.map((r) => ({ ...r, amount: Number(r.amount) }));
}

export async function resolvePayment(adminId: string, paymentId: string, outcome: "PAID" | "NOT_PAID", note: string) {
  const p = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!p) throw new AppError(404, "Payment not found");

  const stale =
    p.status === "AWAITING_CONFIRMATION" &&
    p.cashMarkedAt !== null &&
    Date.now() - p.cashMarkedAt.getTime() >= STALE_MS;
  if (p.status !== "DISPUTED" && !stale) {
    throw new AppError(409, "This payment cannot be resolved yet");
  }

  const res = await prisma.payment.updateMany({
    where: { id: paymentId, status: p.status },
    data: {
      status: outcome === "PAID" ? "PAID" : "FAILED",
      paidAt: outcome === "PAID" ? new Date() : null,
      resolvedById: adminId,
      resolvedNote: note,
    },
  });
  if (res.count === 0) throw new AppError(409, "This payment was just changed. Refresh and try again");
  return { payment: view(await loadPayment(paymentId)) };
}