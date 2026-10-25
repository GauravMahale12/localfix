import type { BookingStatus } from "@prisma/client";
import { distanceKm } from "../../lib/geo.js";
import { prisma } from "../../lib/prisma.js";
import { computeFreeSlots, SEARCH_DAYS, type BusyRange } from "../../lib/slots.js";
import { AppError } from "../../middleware/errorHandler.js";

// Bookings in these states hold their time slot
const BLOCKING: BookingStatus[] = ["PENDING", "ACCEPTED", "IN_PROGRESS"];
const DAY_MS = 86_400_000;

export type SortKey = "best" | "distance" | "price" | "rating";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// 1 = best, 0 = worst among the providers being compared
function lowerIsBetter(value: number, min: number, max: number) {
  return max === min ? 1 : (max - value) / (max - min);
}

// A new provider with no reviews starts near the middle instead of at zero
function ratingScore(avg: number, count: number) {
  return (avg * count + 3.5 * 3) / (count + 3) / 5;
}

async function busyByProvider(providerIds: string[], now: Date) {
  const horizon = new Date(now.getTime() + (SEARCH_DAYS + 1) * DAY_MS);
  const rows = await prisma.booking.findMany({
    where: {
      providerId: { in: providerIds },
      status: { in: BLOCKING },
      scheduledEnd: { gt: now },
      scheduledStart: { lt: horizon },
    },
    select: { providerId: true, scheduledStart: true, scheduledEnd: true },
  });
  const map = new Map<string, BusyRange[]>();
  for (const r of rows) {
    const list = map.get(r.providerId) ?? [];
    list.push({ start: r.scheduledStart, end: r.scheduledEnd });
    map.set(r.providerId, list);
  }
  return map;
}

export async function searchProviders(opts: { serviceSlug: string; lat: number; lng: number; sort: SortKey }) {
  const service = await prisma.service.findFirst({
    where: { slug: opts.serviceSlug, isActive: true },
    select: { id: true, name: true, slug: true },
  });
  if (!service) throw new AppError(404, "Service not found");

  const rows = await prisma.providerService.findMany({
    where: {
      serviceId: service.id,
      provider: { verificationStatus: "VERIFIED", user: { isActive: true } },
    },
    select: {
      startingPrice: true,
      durationMinutes: true,
      provider: {
        select: {
          id: true,
          bio: true,
          experienceYears: true,
          city: true,
          latitude: true,
          longitude: true,
          serviceRadiusKm: true,
          avgRating: true,
          reviewCount: true,
          user: { select: { name: true } },
          availability: { select: { dayOfWeek: true, startTime: true, endTime: true } },
        },
      },
    },
  });

  const now = new Date();

  // Keep only providers whose travel radius covers the customer's location
  const nearby = rows
    .map((r) => ({ r, km: distanceKm(opts.lat, opts.lng, r.provider.latitude, r.provider.longitude) }))
    .filter((x) => x.km <= x.r.provider.serviceRadiusKm);

  const busy = await busyByProvider(nearby.map((x) => x.r.provider.id), now);

  // Keep only providers with at least one free slot in the next 7 days
  const candidates = nearby.flatMap(({ r, km }) => {
    const slots = computeFreeSlots({
      hours: r.provider.availability,
      busy: busy.get(r.provider.id) ?? [],
      durationMin: r.durationMinutes,
      now,
    });
    return slots.length === 0 ? [] : [{ r, km, slots }];
  });
  if (candidates.length === 0) return { service, providers: [] };

  const dists = candidates.map((c) => c.km);
  const prices = candidates.map((c) => Number(c.r.startingPrice));
  const dMin = Math.min(...dists);
  const dMax = Math.max(...dists);
  const pMin = Math.min(...prices);
  const pMax = Math.max(...prices);

  const providers = candidates.map(({ r, km, slots }) => {
    const price = Number(r.startingPrice);
    const rating = ratingScore(r.provider.avgRating, r.provider.reviewCount);
    const near = lowerIsBetter(km, dMin, dMax);
    const cheap = lowerIsBetter(price, pMin, pMax);
    const hoursAway = (slots[0].getTime() - now.getTime()) / 3_600_000;
    const soon = clamp01(1 - hoursAway / (SEARCH_DAYS * 24));

    // The recommendation score from the project plan
    const score = Math.round(100 * (0.35 * rating + 0.25 * near + 0.2 * cheap + 0.2 * soon));

    return {
      providerId: r.provider.id,
      name: r.provider.user.name,
      bio: r.provider.bio,
      experienceYears: r.provider.experienceYears,
      city: r.provider.city,
      avgRating: r.provider.avgRating,
      reviewCount: r.provider.reviewCount,
      startingPrice: price,
      durationMinutes: r.durationMinutes,
      distanceKm: Math.round(km * 10) / 10,
      nextSlot: slots[0],
      score,
    };
  });

  const sorters: Record<SortKey, (a: (typeof providers)[number], b: (typeof providers)[number]) => number> = {
    best: (a, b) => b.score - a.score,
    distance: (a, b) => a.distanceKm - b.distanceKm,
    price: (a, b) => a.startingPrice - b.startingPrice,
    rating: (a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount,
  };
  providers.sort(sorters[opts.sort]);

  return { service, providers };
}

export async function getProviderSlots(providerId: string, serviceSlug: string) {
  const row = await prisma.providerService.findFirst({
    where: {
      providerId,
      service: { slug: serviceSlug, isActive: true },
      provider: { verificationStatus: "VERIFIED", user: { isActive: true } },
    },
    select: {
      startingPrice: true,
      durationMinutes: true,
      provider: { select: { availability: { select: { dayOfWeek: true, startTime: true, endTime: true } } } },
    },
  });
  if (!row) throw new AppError(404, "Provider or service not found");

  const now = new Date();
  const busy = await busyByProvider([providerId], now);
  const slots = computeFreeSlots({
    hours: row.provider.availability,
    busy: busy.get(providerId) ?? [],
    durationMin: row.durationMinutes,
    now,
  });

  return {
    providerId,
    durationMinutes: row.durationMinutes,
    startingPrice: Number(row.startingPrice),
    slots,
  };
}

export async function getProviderPublic(providerId: string, serviceSlug: string) {
  const row = await prisma.providerService.findFirst({
    where: {
      providerId,
      service: { slug: serviceSlug, isActive: true },
      provider: { verificationStatus: "VERIFIED", user: { isActive: true } },
    },
    select: {
      startingPrice: true,
      durationMinutes: true,
      service: { select: { name: true, slug: true } },
      provider: {
        select: {
          id: true,
          bio: true,
          experienceYears: true,
          city: true,
          serviceRadiusKm: true,
          avgRating: true,
          reviewCount: true,
          user: { select: { name: true } },
        },
      },
    },
  });
  if (!row) throw new AppError(404, "Provider or service not found");

  return {
    providerId: row.provider.id,
    name: row.provider.user.name,
    bio: row.provider.bio,
    experienceYears: row.provider.experienceYears,
    city: row.provider.city,
    serviceRadiusKm: row.provider.serviceRadiusKm,
    avgRating: row.provider.avgRating,
    reviewCount: row.provider.reviewCount,
    service: row.service,
    startingPrice: Number(row.startingPrice),
    durationMinutes: row.durationMinutes,
  };
}