const TZ = "Asia/Kolkata";

// "2026-10-19T03:30:00.000Z" -> "9:00 AM"
export function formatTime(value: string | Date) {
  return new Date(value)
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ })
    .toUpperCase();
}

// -> "Mon, 19 Oct"
export function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: TZ,
  });
}

// -> "Mon, 19 Oct, 9:00 AM"
export function formatDateTime(value: string | Date) {
  return `${formatDate(value)}, ${formatTime(value)}`;
}

// -> "₹550"
export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}