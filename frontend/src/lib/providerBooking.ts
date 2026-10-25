import type { BookingStatus } from "@/lib/booking";

export type ProviderBooking = {
  id: string;
  status: BookingStatus;
  scheduledStart: string;
  scheduledEnd: string;
  estimatedPrice: number;
  finalAmount: number | null;
  notes: string | null;
  statusReason: string | null;
  createdAt: string;
  review: { rating: number } | null;
  service: { name: string; slug: string };
  // Phone, email and the exact address appear only after you accept the request
  customer: { name: string; phone?: string | null; email?: string | null };
  address: {
    city: string;
    pincode: string;
    label?: string;
    line1?: string;
    latitude?: number;
    longitude?: number;
  };
};

export const PROVIDER_LABEL: Record<BookingStatus, string> = {
  PENDING: "New request",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  REJECTED: "Declined",
  CANCELLED: "Cancelled",
};