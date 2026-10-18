import type { DocumentType, VerificationStatus } from "@prisma/client";
import { env } from "../../config/env.js";
import { isInLaunchArea } from "../../lib/geo.js";
import { prisma } from "../../lib/prisma.js";
import { detectFileType, uploadPrivateFile } from "../../lib/storage.js";
import { AppError } from "../../middleware/errorHandler.js";
import type { AvailabilityInput, ProfileInput, ProviderServicesInput } from "./provider.schemas.js";

async function requireProfile(userId: string) {
  const profile = await prisma.providerProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError(404, "Create your provider profile first");
  if (profile.verificationStatus === "SUSPENDED") {
    throw new AppError(403, "Your provider account is suspended");
  }
  return profile;
}

export async function getMyProfile(userId: string) {
  const profile = await prisma.providerProfile.findUnique({
    where: { userId },
    include: {
      services: {
        select: {
          startingPrice: true,
          durationMinutes: true,
          service: { select: { id: true, name: true, slug: true } },
        },
      },
      availability: {
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
        select: { dayOfWeek: true, startTime: true, endTime: true },
      },
      // only metadata: file paths and links are never sent to the provider
      documents: { select: { type: true, mimeType: true, sizeBytes: true, updatedAt: true } },
    },
  });
  if (!profile) throw new AppError(404, "No provider profile yet");
  return profile;
}

export async function saveProfile(userId: string, input: ProfileInput) {
  if (input.locationSource === "GPS" && (input.locationAccuracyM ?? 0) > 500) {
    throw new AppError(400, "Location is not accurate enough. Move the pin to your exact spot and confirm it");
  }
  if (!isInLaunchArea(input.latitude, input.longitude)) {
    throw new AppError(
      400,
      `We currently serve only ${env.LAUNCH_AREA_NAME} (within ${env.LAUNCH_RADIUS_KM} km of the city centre)`
    );
  }

  const existing = await prisma.providerProfile.findUnique({
    where: { userId },
    select: { verificationStatus: true },
  });
  if (existing?.verificationStatus === "SUSPENDED") {
    throw new AppError(403, "Your provider account is suspended");
  }

  return prisma.providerProfile.upsert({
    where: { userId },
    create: { userId, ...input },
    update: input,
  });
}

export async function setServices(userId: string, input: ProviderServicesInput) {
  const profile = await requireProfile(userId);

  const ids = input.services.map((s) => s.serviceId);
  if (new Set(ids).size !== ids.length) throw new AppError(400, "Each service can only be listed once");

  const valid = await prisma.service.count({ where: { id: { in: ids }, isActive: true } });
  if (valid !== ids.length) throw new AppError(400, "One or more services are invalid");

  await prisma.$transaction([
    prisma.providerService.deleteMany({ where: { providerId: profile.id } }),
    prisma.providerService.createMany({
      data: input.services.map((s) => ({
        providerId: profile.id,
        serviceId: s.serviceId,
        startingPrice: Math.round(s.startingPrice * 100) / 100,
        durationMinutes: s.durationMinutes,
      })),
    }),
  ]);

  return prisma.providerService.findMany({
    where: { providerId: profile.id },
    select: {
      startingPrice: true,
      durationMinutes: true,
      service: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function setAvailability(userId: string, input: AvailabilityInput) {
  const profile = await requireProfile(userId);

  await prisma.$transaction([
    prisma.availability.deleteMany({ where: { providerId: profile.id } }),
    prisma.availability.createMany({
      data: input.hours.map((h) => ({
        providerId: profile.id,
        dayOfWeek: h.dayOfWeek,
        startTime: h.startTime,
        endTime: h.endTime,
      })),
    }),
  ]);

  return prisma.availability.findMany({
    where: { providerId: profile.id },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    select: { dayOfWeek: true, startTime: true, endTime: true },
  });
}

export async function uploadDocument(
  userId: string,
  type: DocumentType,
  file: Express.Multer.File | undefined
) {
  const profile = await requireProfile(userId);

  // Files cannot be swapped during review or after verification
  if (profile.verificationStatus !== "PENDING" && profile.verificationStatus !== "REJECTED") {
    throw new AppError(409, "Documents cannot be changed while under review or after verification");
  }
  if (!file) throw new AppError(400, "Attach a file in the form field named 'file'");

  const mime = detectFileType(file.buffer);
  if (!mime) throw new AppError(400, "Only JPG, PNG or PDF files are allowed");
  if (type === "PROFILE_PHOTO" && mime === "application/pdf") {
    throw new AppError(400, "Profile photo must be a JPG or PNG image");
  }

  const storagePath = `${profile.id}/${type.toLowerCase()}`;
  await uploadPrivateFile(storagePath, file.buffer, mime);

  const doc = await prisma.providerDocument.upsert({
    where: { providerId_type: { providerId: profile.id, type } },
    create: { providerId: profile.id, type, storagePath, mimeType: mime, sizeBytes: file.size },
    update: { storagePath, mimeType: mime, sizeBytes: file.size },
  });
  return { type: doc.type, mimeType: doc.mimeType, sizeBytes: doc.sizeBytes, uploadedAt: doc.updatedAt };
}

export async function submitForReview(userId: string) {
  const profile = await requireProfile(userId);

  const [serviceCount, hoursCount, docs] = await Promise.all([
    prisma.providerService.count({ where: { providerId: profile.id } }),
    prisma.availability.count({ where: { providerId: profile.id } }),
    prisma.providerDocument.findMany({ where: { providerId: profile.id }, select: { type: true } }),
  ]);

  const missing: string[] = [];
  if (serviceCount === 0) missing.push("at least one service with a starting price");
  if (hoursCount === 0) missing.push("your weekly working hours");
  if (!docs.some((d) => d.type === "ID_PROOF")) missing.push("a government photo ID");
  if (!docs.some((d) => d.type === "PROFILE_PHOTO")) missing.push("a profile photo");
  if (missing.length > 0) throw new AppError(400, `Before submitting, add: ${missing.join(", ")}`);

  await transition({
    providerId: profile.id,
    from: ["PENDING", "REJECTED"],
    to: "DOCUMENTS_SUBMITTED",
    actorId: userId,
    byAdmin: false,
  });
  return { status: "DOCUMENTS_SUBMITTED" };
}

// The only place a provider's status changes. Guarded and logged.
export async function transition(opts: {
  providerId: string;
  from: VerificationStatus[];
  to: VerificationStatus;
  actorId: string;
  byAdmin: boolean;
  reason?: string;
}) {
  await prisma.$transaction(async (tx) => {
    const current = await tx.providerProfile.findUnique({
      where: { id: opts.providerId },
      select: { verificationStatus: true },
    });
    if (!current) throw new AppError(404, "Provider not found");

    const updated = await tx.providerProfile.updateMany({
      where: { id: opts.providerId, verificationStatus: { in: opts.from } },
      data: {
        verificationStatus: opts.to,
        rejectionReason: opts.reason ?? null,
        ...(opts.byAdmin ? { reviewedAt: new Date(), reviewedById: opts.actorId } : {}),
      },
    });
    if (updated.count === 0) {
      throw new AppError(409, `Provider is currently ${current.verificationStatus}, so this action is not allowed`);
    }

    await tx.providerStatusLog.create({
      data: {
        providerId: opts.providerId,
        fromStatus: current.verificationStatus,
        toStatus: opts.to,
        actorId: opts.actorId,
        reason: opts.reason,
      },
    });
  });
}