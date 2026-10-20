import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middleware/errorHandler.js";

// "Test Customer" -> "Test C." so customers' full names are not shown publicly
function shortName(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[1][0].toUpperCase()}.` : parts[0];
}

export async function createReview(
  customerId: string,
  input: { bookingId: string; rating: number; comment?: string }
) {
  const b = await prisma.booking.findFirst({
    where: { id: input.bookingId, customerId },
    select: { id: true, status: true, providerId: true, review: { select: { id: true } } },
  });
  if (!b) throw new AppError(404, "Booking not found");
  if (b.status !== "COMPLETED") throw new AppError(409, "You can review a job only after it is completed");
  if (b.review) throw new AppError(409, "You have already reviewed this job");

  const review = await prisma.$transaction(async (tx) => {
    // One rating update per provider at a time, so the average stays correct
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"review:" + b.providerId}))`;

    const created = await tx.review.create({
      data: {
        bookingId: b.id,
        customerId,
        providerId: b.providerId,
        rating: input.rating,
        comment: input.comment,
      },
      select: { id: true, rating: true, comment: true, createdAt: true },
    });

    const agg = await tx.review.aggregate({
      where: { providerId: b.providerId },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await tx.providerProfile.update({
      where: { id: b.providerId },
      data: {
        avgRating: Math.round((agg._avg.rating ?? 0) * 100) / 100,
        reviewCount: agg._count._all,
      },
    });
    return created;
  });

  return review;
}

export async function listProviderReviews(providerId: string) {
  const rows = await prisma.review.findMany({
    where: { providerId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { rating: true, comment: true, createdAt: true, customer: { select: { name: true } } },
  });
  return rows.map((r) => ({
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt,
    customerName: shortName(r.customer.name),
  }));
}