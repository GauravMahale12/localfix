export type VerificationStatus = "PENDING" | "DOCUMENTS_SUBMITTED" | "VERIFIED" | "REJECTED" | "SUSPENDED";

export type AdminProvider = {
  id: string;
  city: string;
  pincode: string | null;
  latitude: number;
  longitude: number;
  locationSource: "GPS" | "PIN_DROP" | "SEARCH";
  serviceRadiusKm: number;
  experienceYears: number;
  bio: string | null;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  updatedAt: string;
  user: { name: string; email: string | null; phone: string | null };
  services: { startingPrice: string | number; service: { name: string } }[];
  documents: { type: "ID_PROOF" | "PROFILE_PHOTO"; mimeType: string }[];
};

export type AdminPayment = {
  id: string;
  amount: number;
  method?: "CASH" | "ONLINE" | "UPI";
  status: string;
  cashMarkedAt: string | null;
  disputeReason: string | null;
  booking: {
    id: string;
    service: { name: string };
    customer: { name: string; email: string | null; phone: string | null };
    provider: { user: { name: string } };
  };
};

export const ADMIN_STATUS: Record<VerificationStatus, { label: string; tone: string }> = {
  DOCUMENTS_SUBMITTED: { label: "Awaiting review", tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300" },
  VERIFIED: { label: "Verified", tone: "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300" },
  REJECTED: { label: "Rejected", tone: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300" },
  SUSPENDED: { label: "Suspended", tone: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300" },
  PENDING: { label: "Not submitted", tone: "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300" },
};