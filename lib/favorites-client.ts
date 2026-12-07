import { apiFetch } from "@/lib/services/http";
import type { Property } from "@/lib/types";

type FavoriteRow = { id: string; propertyId: string; property?: Property | null };

export async function fetchFavoriteProperties(): Promise<Property[]> {
  const rows = await apiFetch<FavoriteRow[]>("/api/favorites", {}, true);
  return (Array.isArray(rows) ? rows : [])
    .map((r) => r.property)
    .filter((p): p is Property => Boolean(p));
}

export async function fetchFavoriteIds(): Promise<string[]> {
  const rows = await apiFetch<{ propertyId: string }[]>("/api/favorites?ids=1", {}, true);
  return (Array.isArray(rows) ? rows : []).map((r) => r.propertyId);
}

export async function addFavorite(propertyId: string): Promise<void> {
  await apiFetch(`/api/favorites/${propertyId}`, { method: "POST" }, true);
}

export async function removeFavorite(propertyId: string): Promise<void> {
  await apiFetch(`/api/favorites/${propertyId}`, { method: "DELETE" }, true);
}
