import type { Role } from "@/lib/types";

/** Where each role lands after signing in, and what "Go to Dashboard" opens. */
export const ROLE_HOME: Record<Role, string> = {
  TENANT: "/dashboard/tenant",
  LANDLORD: "/landlord/dashboard",
  ADMIN: "/admin/verifications", // switch to /admin/dashboard once that page uses real data
  HUNTER: "/hunter/dashboard",
};

const PRIVATE_AREAS: { prefix: string; roles: Role[] }[] = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/landlord", roles: ["LANDLORD"] },
  { prefix: "/hunter", roles: ["HUNTER", "ADMIN"] },
  { prefix: "/portal", roles: ["ADMIN"] },
  { prefix: "/dashboard", roles: ["TENANT"] },
];

/**
 * Where to send someone after login. Only same-site paths are allowed, never an auth page,
 * and never another role's private area. Anything else falls back to the role's home.
 */
export function safeNext(next: string | null | undefined, role: Role): string {
  const fallback = ROLE_HOME[role];
  if (!next) return fallback;

  // Must be a plain same-site path. Blocks "//evil.com", "/\evil.com" and control characters.
  if (!next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001F]/.test(next)) {
    return fallback;
  }
  if (/^\/(login|signup|logout|forgot-password|reset-password|verify-account)(\/|\?|#|$)/.test(next)) {
    return fallback;
  }

  const path = next.split(/[?#]/)[0];
  const area = PRIVATE_AREAS.find((a) => path === a.prefix || path.startsWith(`${a.prefix}/`));
  if (area && !area.roles.includes(role)) return fallback;

  return next;
}