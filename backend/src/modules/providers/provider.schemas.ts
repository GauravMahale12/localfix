import { z } from "zod";

export const profileSchema = z.object({
  bio: z.string().trim().max(500).optional(),
  experienceYears: z.number().int().min(0).max(60).default(0),
  city: z.string().trim().min(2).max(60),
  pincode: z.string().regex(/^\d{6}$/, "Pincode must be 6 digits").optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  locationSource: z.enum(["GPS", "PIN_DROP", "SEARCH"]).default("PIN_DROP"),
  locationAccuracyM: z.number().int().min(0).max(100000).optional(),
  serviceRadiusKm: z.number().int().min(1).max(30).default(10),
});

export const providerServicesSchema = z.object({
  services: z
    .array(
      z.object({
        serviceId: z.string().uuid(),
        startingPrice: z.number().min(50).max(100000),
      })
    )
    .min(1)
    .max(10),
});

export const documentKeySchema = z.enum(["id_proof", "profile_photo"]);
export const documentTypeByKey = {
  id_proof: "ID_PROOF",
  profile_photo: "PROFILE_PHOTO",
} as const;

export type ProfileInput = z.infer<typeof profileSchema>;
export type ProviderServicesInput = z.infer<typeof providerServicesSchema>;