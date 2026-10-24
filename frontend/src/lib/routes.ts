import type { Role } from "@/components/AuthProvider";

// Where each kind of user lands after logging in
export function homeFor(role: Role) {
  return role === "PROVIDER" ? "/provider" : "/";
}