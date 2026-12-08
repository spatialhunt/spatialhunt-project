/** "Oluwaseun David Olajide" becomes "Oluwaseun O." (used wherever one user sees another). */
export function displayName(full?: string | null, fallback = "User"): string {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}