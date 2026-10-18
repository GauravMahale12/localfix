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
        durationMinutes: z
          .number()
          .int()
          .min(30)
          .max(480)
          .refine((v) => v % 30 === 0, "Duration must be in 30-minute steps")
          .default(120),
      })
    )
    .min(1)
    .max(10),
});

const time = z.string().regex(/^([01]\d|2[0-3]):(00|30)$/, "Use HH:MM in 30-minute steps, for example 09:00");

export const availabilitySchema = z
  .object({
    hours: z
      .array(
        z.object({
          dayOfWeek: z.number().int().min(0).max(6), // 0 = Sunday ... 6 = Saturday
          startTime: time,
          endTime: time,
        })
      )
      .min(1)
      .max(28),
  })
  .superRefine((val, ctx) => {
    const byDay = new Map<number, { startTime: string; endTime: string }[]>();
    for (const h of val.hours) {
      if (h.startTime >= h.endTime) {
        ctx.addIssue({ code: "custom", message: "End time must be after start time" });
      }
      byDay.set(h.dayOfWeek, [...(byDay.get(h.dayOfWeek) ?? []), h]);
    }
    for (const list of byDay.values()) {
      list.sort((a, b) => a.startTime.localeCompare(b.startTime));
      for (let i = 1; i < list.length; i++) {
        if (list[i].startTime < list[i - 1].endTime) {
          ctx.addIssue({ code: "custom", message: "Working hours on the same day must not overlap" });
        }
      }
    }
  });

export const documentKeySchema = z.enum(["id_proof", "profile_photo"]);
export const documentTypeByKey = {
  id_proof: "ID_PROOF",
  profile_photo: "PROFILE_PHOTO",
} as const;

export type ProfileInput = z.infer<typeof profileSchema>;
export type ProviderServicesInput = z.infer<typeof providerServicesSchema>;
export type AvailabilityInput = z.infer<typeof availabilitySchema>;