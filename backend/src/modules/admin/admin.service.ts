import type { DocumentType, VerificationStatus } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { createViewUrl } from "../../lib/storage.js";
import { AppError } from "../../middleware/errorHandler.js";
import { transition } from "../providers/provider.service.js";

export function listProviders(status: VerificationStatus) {
  return prisma.providerProfile.findMany({
    where: { verificationStatus: status },
    orderBy: { updatedAt: "asc" },
    take: 100,
    select: {
      id: true,
      city: true,
      pincode: true,
      latitude: true,
      longitude: true,
      locationSource: true,
      serviceRadiusKm: true,
      experienceYears: true,
      bio: true,
      verificationStatus: true,
      rejectionReason: true,
      updatedAt: true,
      user: { select: { name: true, email: true, phone: true } },
      services: { select: { startingPrice: true, service: { select: { name: true } } } },
      documents: { select: { type: true, mimeType: true } },
    },
  });
}

export async function getDocumentUrl(providerId: string, type: DocumentType) {
  const doc = await prisma.providerDocument.findUnique({
    where: { providerId_type: { providerId, type } },
  });
  if (!doc) throw new AppError(404, "Document not uploaded");
  return { url: await createViewUrl(doc.storagePath, 300), expiresInSeconds: 300 };
}

export async function verifyProvider(providerId: string, adminId: string) {
  await transition({ providerId, from: ["DOCUMENTS_SUBMITTED"], to: "VERIFIED", actorId: adminId, byAdmin: true });
}

export async function rejectProvider(providerId: string, adminId: string, reason: string) {
  await transition({ providerId, from: ["DOCUMENTS_SUBMITTED"], to: "REJECTED", actorId: adminId, byAdmin: true, reason });
}

export async function suspendProvider(providerId: string, adminId: string, reason: string) {
  await transition({ providerId, from: ["VERIFIED"], to: "SUSPENDED", actorId: adminId, byAdmin: true, reason });
}