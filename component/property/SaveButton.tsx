/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { addFavorite, fetchFavoriteIds, removeFavorite } from "@/lib/favorites-client";
import { describeApiError } from "@/lib/form-helpers";
import { useAuthSession } from "@/lib/use-auth-session";

/** Save / unsave a listing. Only tenants can save; others don't see the button. */
export function SaveButton({ propertyId, ownerId }: { propertyId: string; ownerId?: string }) {
  const session = useAuthSession();
  const pathname = usePathname();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isTenant = session?.role === "TENANT";

  useEffect(() => {
    if (!isTenant) return;
    let cancelled = false;
    fetchFavoriteIds()
      .then((ids) => {
        if (!cancelled) setSaved(ids.includes(propertyId));
      })
      .catch(() => {
        // If this fails the button simply starts as "Save"; saving still works.
      });
    return () => {
      cancelled = true;
    };
  }, [isTenant, propertyId]);

  const cls = "flex items-center gap-2 text-sm font-medium transition hover:text-[#1E5A4F]";

  if (!session) {
    return (
      <Link href={`/login?next=${encodeURIComponent(pathname)}`} className={cls}>
        <img src="/save.svg" alt="" className="h-4 w-4" />
        Save
      </Link>
    );
  }
  if (!isTenant || session.userId === ownerId) return null;

  async function toggle() {
    if (busy) return;
    const next = !saved;
    setBusy(true);
    setError(null);
    setSaved(next); // show the change straight away, undo it if the server says no
    try {
      if (next) await addFavorite(propertyId);
      else await removeFavorite(propertyId);
    } catch (err) {
      setSaved(!next);
      const d = describeApiError(err);
      setError(d.network ? "No connection. Try again." : d.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="flex flex-col items-end">
      <button
        type="button"
        onClick={() => void toggle()}
        aria-pressed={saved}
        className={`${cls} ${saved ? "text-[#1E5A4F]" : ""}`}
      >
        <img src="/save.svg" alt="" className="h-4 w-4" />
        {saved ? "Saved" : "Save"}
      </button>
      {error && <span className="mt-1 text-xs text-[#B42318]">{error}</span>}
    </span>
  );
}