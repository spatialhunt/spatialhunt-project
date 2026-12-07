import { ApiError } from "@/lib/services/http";

export type DescribedError = { message: string; network: boolean };

/** Only http(s) links are safe to open from an admin screen. */
export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** Turns any thrown error into something a person can read. */
export function describeApiError(err: unknown): DescribedError {
  if (err instanceof ApiError) {
    const body = err.body as { message?: unknown } | string | null;
    const raw = body && typeof body === "object" ? body.message : undefined;

    // Zod failures can arrive as an array of issues
    if (Array.isArray(raw)) {
      const text = raw
        .map((issue) => {
          if (issue && typeof issue === "object" && "message" in issue) {
            const i = issue as { message?: unknown; path?: unknown };
            const field = Array.isArray(i.path) && i.path.length ? `${i.path.join(".")}: ` : "";
            return `${field}${String(i.message)}`;
          }
          return String(issue);
        })
        .join("; ");
      return { message: text, network: false };
    }
    return { message: err.message, network: false };
  }
  // Not an ApiError means the request never completed (offline, DNS, blocked)
  return { message: "", network: true };
}