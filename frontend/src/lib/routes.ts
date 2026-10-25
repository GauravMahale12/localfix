import type { Role } from "@/components/AuthProvider";

// Where each kind of user lands after logging in
export function homeFor(role: Role) {
  if (role === "PROVIDER") return "/provider";
  if (role === "ADMIN") return "/admin";
  return "/";
}

// Only allow in-site paths, so a login link cannot send people to another website
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}