export type Status = "PENDING" | "DOCUMENTS_SUBMITTED" | "VERIFIED" | "REJECTED" | "SUSPENDED";

export type Profile = {
  bio: string | null;
  experienceYears: number;
  city: string;
  pincode: string | null;
  latitude: number;
  longitude: number;
  serviceRadiusKm: number;
  verificationStatus: Status;
  rejectionReason: string | null;
  services: {
    startingPrice: string | number;
    durationMinutes: number;
    service: { id: string; name: string; slug: string };
  }[];
  availability: { dayOfWeek: number; startTime: string; endTime: string }[];
  documents: { type: "ID_PROOF" | "PROFILE_PHOTO"; mimeType: string; sizeBytes: number; updatedAt: string }[];
};

export type ServiceInfo = { id: string; name: string; slug: string; description: string | null };