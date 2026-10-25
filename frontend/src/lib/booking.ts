export type BookingStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type PaymentStatus = "PENDING" | "AWAITING_CONFIRMATION" | "PAID" | "DISPUTED" | "FAILED" | "REFUNDED";

export type Booking = {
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
  provider: { id: string; name: string };
  address: { label: string; line1: string; city: string; pincode: string };
};

export type PaymentInfo = {
  id: string;
  bookingId: string;
  amount: number;
  method: "CASH" | "ONLINE";
  status: PaymentStatus;
  cashMarkedAt: string | null;
  paidAt: string | null;
  disputeReason: string | null;
  resolvedNote: string | null;
};

export type PaymentResponse = {
  bookingStatus: BookingStatus;
  finalAmount: number | null;
  payment: PaymentInfo | null;
};

export const STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: "Waiting for provider",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  REJECTED: "Declined",
  CANCELLED: "Cancelled",
};

export const STATUS_TONE: Record<BookingStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  ACCEPTED: "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300",
  IN_PROGRESS: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300",
  COMPLETED: "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  CANCELLED: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300",
};