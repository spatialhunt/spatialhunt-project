import type { Property } from "@/lib/types";

export function formatNaira(value: number | string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "₦—";
  return `₦${n.toLocaleString("en-NG")}`;
}

export function formatPeriod(p?: string | null): string {
  if (p === "MONTHLY") return "/month";
  if (p === "YEARLY") return "/year";
  return "";
}

/** First real photo (never the walkthrough video), in the landlord's chosen order. */
export function coverPhotoUrl(p: Property): string {
  const photos = (p.photos ?? [])
    .filter((x) => !x.isWalkthroughVideo)
    .sort((a, b) => a.order - b.order);
  return photos[0]?.url ?? "";
}