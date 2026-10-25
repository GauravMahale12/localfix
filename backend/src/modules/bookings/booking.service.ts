import { env } from "../../config/env.js";
import type { BookingStatus, Prisma } from "@prisma/client";
import { distanceKm } from "../../lib/geo.js";
import { prisma } from "../../lib/prisma.js";
import { computeFreeSlots, SEARCH_DAYS } from "../../lib/slots.js";
import { AppError } from "../../middleware/errorHandler.js";
import type { CreateBookingInput } from "./booking.schemas.js";

// Bookings in these states hold their time slot
const BLOCKING: BookingStatus[] = ["PENDING", "ACCEPTED", "IN_PROGRESS"];
const CONTACT_VISIBLE: BookingStatus[] = ["ACCEPTED", "IN_PROGRESS", "COMPLETED"];
const MAX_PENDING_PER_CUSTOMER = 5;
const MAX_FINAL_MULTIPLIER = 1.5; // final amount: at most 50% above the estimate
const EARLY_START_MS = env.BOOKING_EARLY_START_MIN * 60 * 1000;
const DAY_MS = 86_400_000;

const money = (d: Prisma.Decimal | null) => (d === null ? null : Number(d));

const bookingSelect = {
  id: true,
  status: true,
  scheduledStart: true,
  scheduledEnd: true,
  estimatedPrice: true,
  finalAmount: true,
  notes: true,
  statusReason: true,
  review: { select: { rating: true } },
  createdAt: true,
  service: { select: { name: true, slug: true } },
  provider: { select: { id: true, user: { select: { name: true } } } },
  customer: { select: { name: true, phone: true, email: true } },
  address: {
    select: { label: true, line1: true, city: true, pincode: true, latitude: true, longitude: true },
  },
} satisfies Prisma.BookingSelect;

type BookingRow = Prisma.BookingGetPayload<{ select: typeof bookingSelect }>;

function base(b: BookingRow) {
  return {
    id: b.id,
    status: b.status,
    scheduledStart: b.scheduledStart,
    scheduledEnd: b.scheduledEnd,
    estimatedPrice: money(b.estimatedPrice),
    finalAmount: money(b.finalAmount),
    notes: b.notes,
    statusReason: b.statusReason,
    review: b.review,
    createdAt: b.createdAt,
    service: b.service,
  };
}

function forCustomer(b: BookingRow) {
  return {
    ...base(b),
    provider: { id: b.provider.id, name: b.provider.user.name },
    address: { label: b.address.label, line1: b.address.line1, city: b.address.city, pincode: b.address.pincode },
  };
}

// Contact details and the exact address are shared only after the provider accepts
function forProvider(b: BookingRow) {
  const open = CONTACT_VISIBLE.includes(b.status);
  return {
    ...base(b),
    customer: open
      ? { name: b.customer.name, phone: b.customer.phone, email: b.customer.email }
      : { name: b.customer.name },
    address: open
      ? b.address
      : { city: b.address.city, pincode: b.address.pincode },
  };
}

function assertStatus(current: BookingStatus, allowed: BookingStatus[]) {
  if (!allowed.includes(current)) {
    throw new AppError(409, `This booking is ${current}, so this action is not allowed`);
  }
}

// Atomic: the status only changes if it is still what we expect
async function move(
  where: Prisma.BookingWhereInput,
  id: string,
  from: BookingStatus[],
  data: Prisma.BookingUpdateManyMutationInput
) {
  const res = await prisma.booking.updateMany({ where: { ...where, id, status: { in: from } }, data });
  if (res.count === 0) {
    throw new AppError(409, "This booking was just changed. Refresh and try again");
  }
}

// ---------- Customer ----------

export async function createBooking(customerId: string, input: CreateBookingInput) {
  const start = new Date(input.startTime);

  const [address, offer] = await Promise.all([
    prisma.address.findFirst({ where: { id: input.addressId, userId: customerId } }),
    prisma.providerService.findFirst({
      where: {
        providerId: input.providerId,
        service: { slug: input.service, isActive: true },
        provider: { verificationStatus: "VERIFIED", user: { isActive: true } },
      },
      select: {
        serviceId: true,
        startingPrice: true,
        durationMinutes: true,
        provider: {
          select: {
            latitude: true,
            longitude: true,
            serviceRadiusKm: true,
            availability: { select: { dayOfWeek: true, startTime: true, endTime: true } },
          },
        },
      },
    }),
  ]);
  if (!address) throw new AppError(404, "Address not found");
  if (!offer) throw new AppError(404, "This provider or service is not available");

  const km = distanceKm(address.latitude, address.longitude, offer.provider.latitude, offer.provider.longitude);
  if (km > offer.provider.serviceRadiusKm) {
    throw new AppError(400, "This provider does not serve your address");
  }

  const pending = await prisma.booking.count({ where: { customerId, status: "PENDING" } });
  if (pending >= MAX_PENDING_PER_CUSTOMER) {
    throw new AppError(429, "You have too many pending requests. Wait for providers to respond");
  }

  const end = new Date(start.getTime() + offer.durationMinutes * 60000);

  const created = await prisma.$transaction(async (tx) => {
    // Only one booking at a time can be checked and saved for this provider
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${input.providerId}::text))`;

    const now = new Date();
    const busyRows = await tx.booking.findMany({
      where: {
        providerId: input.providerId,
        status: { in: BLOCKING },
        scheduledEnd: { gt: now },
        scheduledStart: { lt: new Date(now.getTime() + (SEARCH_DAYS + 1) * DAY_MS) },
      },
      select: { scheduledStart: true, scheduledEnd: true },
    });

    const slots = computeFreeSlots({
      hours: offer.provider.availability,
      busy: busyRows.map((r) => ({ start: r.scheduledStart, end: r.scheduledEnd })),
      durationMin: offer.durationMinutes,
      now,
    });
    if (!slots.some((s) => s.getTime() === start.getTime())) {
      throw new AppError(409, "That time is no longer available. Please pick another slot");
    }

    return tx.booking.create({
      data: {
        customerId,
        providerId: input.providerId,
        serviceId: offer.serviceId,
        addressId: input.addressId,
        scheduledStart: start,
        scheduledEnd: end,
        estimatedPrice: offer.startingPrice,
        notes: input.notes,
      },
      select: bookingSelect,
    });
  });

  return forCustomer(created);
}

export async function listForCustomer(customerId: string, status?: BookingStatus) {
  const rows = await prisma.booking.findMany({
    where: { customerId, ...(status ? { status } : {}) },
    orderBy: { scheduledStart: "desc" },
    take: 50,
    select: bookingSelect,
  });
  return rows.map(forCustomer);
}

export async function getForCustomer(customerId: string, id: string) {
  const b = await prisma.booking.findFirst({ where: { id, customerId }, select: bookingSelect });
  if (!b) throw new AppError(404, "Booking not found");
  return forCustomer(b);
}

export async function cancelByCustomer(customerId: string, id: string) {
  const b = await prisma.booking.findFirst({ where: { id, customerId }, select: { status: true } });
  if (!b) throw new AppError(404, "Booking not found");
  // Rule: a customer can cancel only until the provider accepts
  assertStatus(b.status, ["PENDING"]);
  await move({ customerId }, id, ["PENDING"], { status: "CANCELLED", statusReason: "Cancelled by customer" });
  return getForCustomer(customerId, id);
}

// ---------- Provider ----------

async function providerIdFor(userId: string) {
  const p = await prisma.providerProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!p) throw new AppError(404, "Provider profile not found");
  return p.id;
}

async function loadForProvider(userId: string, id: string) {
  const providerId = await providerIdFor(userId);
  const booking = await prisma.booking.findFirst({
    where: { id, providerId },
    select: { status: true, scheduledStart: true, estimatedPrice: true },
  });
  if (!booking) throw new AppError(404, "Booking not found");
  return { providerId, booking };
}

async function providerView(id: string) {
  const b = await prisma.booking.findUniqueOrThrow({ where: { id }, select: bookingSelect });
  return forProvider(b);
}

export async function listForProvider(userId: string, status?: BookingStatus) {
  const providerId = await providerIdFor(userId);
  const rows = await prisma.booking.findMany({
    where: { providerId, ...(status ? { status } : {}) },
    orderBy: { scheduledStart: "desc" },
    take: 50,
    select: bookingSelect,
  });
  return rows.map(forProvider);
}

export async function acceptBooking(userId: string, id: string) {
  const { providerId, booking } = await loadForProvider(userId, id);
  assertStatus(booking.status, ["PENDING"]);
  if (booking.scheduledStart.getTime() <= Date.now()) {
    throw new AppError(409, "This time has already passed");
  }
  await move({ providerId }, id, ["PENDING"], { status: "ACCEPTED" });
  return providerView(id);
}

export async function rejectBooking(userId: string, id: string, reason?: string) {
  const { providerId, booking } = await loadForProvider(userId, id);
  assertStatus(booking.status, ["PENDING"]);
  await move({ providerId }, id, ["PENDING"], { status: "REJECTED", statusReason: reason ?? "Declined by provider" });
  return providerView(id);
}

export async function startBooking(userId: string, id: string) {
  const { providerId, booking } = await loadForProvider(userId, id);
  assertStatus(booking.status, ["ACCEPTED"]);
  if (Date.now() < booking.scheduledStart.getTime() - EARLY_START_MS) {
    throw new AppError(409, `You can start a job up to ${env.BOOKING_EARLY_START_MIN} minutes before its scheduled time`);
  
  }
  await move({ providerId }, id, ["ACCEPTED"], { status: "IN_PROGRESS" });
  return providerView(id);
}

export async function completeBooking(userId: string, id: string, finalAmount: number) {
  const { providerId, booking } = await loadForProvider(userId, id);
  assertStatus(booking.status, ["IN_PROGRESS"]);

  const estimate = Number(booking.estimatedPrice);
  const max = Math.round(estimate * MAX_FINAL_MULTIPLIER * 100) / 100;
  if (finalAmount > max) {
    throw new AppError(400, `The final amount cannot be more than ${max} (50% above the estimate of ${estimate})`);
  }

  await move({ providerId }, id, ["IN_PROGRESS"], {
    status: "COMPLETED",
    finalAmount: Math.round(finalAmount * 100) / 100,
  });
  return providerView(id);
}

export async function cancelByProvider(userId: string, id: string, reason: string) {
  const { providerId, booking } = await loadForProvider(userId, id);
  assertStatus(booking.status, ["ACCEPTED"]);
  await move({ providerId }, id, ["ACCEPTED"], { status: "CANCELLED", statusReason: reason });
  return providerView(id);
}