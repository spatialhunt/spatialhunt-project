/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import PropertyCard from "@/component/properties/PropertyCard";
import { propertyService } from "@/lib/services/property.service";
import { coverPhotoUrl, formatNaira, formatPeriod } from "@/lib/property-display";
import type { Property } from "@/lib/types";

// ─── helpers ─────────────────────────────────────────────────────────────────

/** Naïve price string → number parser for the legacy string-based filter. */
function parsePriceStr(s: string): number {
  return Number(s.replace(/[₦,]/g, "").split("/")[0]);
}

function propertyToCardProps(p: Property) {
  return {
    id: p.id,
    image: coverPhotoUrl(p),
    title: p.title,
    location: `${p.address}, ${p.city}`,
    price: `${formatNaira(p.price)}${formatPeriod(p.pricePeriod)}`,
    beds: p.bedrooms,
    bathrooms: p.bathrooms,
    parking: p.amenities?.includes("Parking") ? 1 : 0,
    description: p.description,
    verified: p.status === "VERIFIED",
  };
}

// ─── skeleton card ───────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="w-full overflow-hidden rounded-[10px] border border-[#EEEEEE] bg-white">
      <div className="flex flex-col sm:flex-row sm:items-stretch">
        <div className="h-48 w-full animate-pulse bg-[#EAEAEA] sm:h-auto sm:w-[140px] md:w-40" />
        <div className="flex flex-1 flex-col gap-3 p-4 md:p-5">
          <div className="h-4 w-3/4 animate-pulse rounded bg-[#EAEAEA]" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-[#EAEAEA]" />
          <div className="flex gap-3">
            <div className="h-3 w-16 animate-pulse rounded bg-[#EAEAEA]" />
            <div className="h-3 w-16 animate-pulse rounded bg-[#EAEAEA]" />
            <div className="h-3 w-16 animate-pulse rounded bg-[#EAEAEA]" />
          </div>
          <div className="h-3 w-full animate-pulse rounded bg-[#EAEAEA]" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-[#EAEAEA]" />
          <div className="mt-auto flex items-center justify-between">
            <div className="h-5 w-28 animate-pulse rounded bg-[#EAEAEA]" />
            <div className="h-8 w-24 animate-pulse rounded-[7px] bg-[#EAEAEA]" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── sort helper ─────────────────────────────────────────────────────────────

type SortKey = "newest" | "price-asc" | "price-desc" | "beds-asc";

function sortProperties(list: Property[], key: SortKey): Property[] {
  const copy = [...list];
  switch (key) {
    case "price-asc":
      return copy.sort((a, b) => Number(a.price) - Number(b.price));
    case "price-desc":
      return copy.sort((a, b) => Number(b.price) - Number(a.price));
    case "beds-asc":
      return copy.sort((a, b) => a.bedrooms - b.bedrooms);
    case "newest":
    default:
      return copy.sort(
        (a, b) =>
          new Date(b.createdAt ?? 0).getTime() -
          new Date(a.createdAt ?? 0).getTime(),
      );
  }
}

// ─── component ───────────────────────────────────────────────────────────────

const PAGE_SIZE = 10;

const PropertyResults = () => {
  const searchParams = useSearchParams();

  const [allProperties, setAllProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);

  // ── derive API filter params from URL ──────────────────────────────────────
  const apiFilters = useMemo(() => {
    const location = searchParams.get("location") ?? "";
    const propertyType = searchParams.get("propertyType") ?? "";
    const priceRange = searchParams.get("priceRange") ?? "";
    const bedrooms = searchParams.get("bedrooms") ?? "";

    return {
      location: location || undefined,
      type: propertyType
        ? propertyType.toUpperCase().replace(/\s+/g, "_")
        : undefined,
      maxPrice: priceRange ? parsePriceStr(priceRange) || undefined : undefined,
      bedrooms: bedrooms
        ? bedrooms === "4+ Bedrooms"
          ? undefined // API can't do "4+" simply; filtered client-side
          : parseInt(bedrooms)
        : undefined,
    };
  }, [searchParams]);

  // ── fetch whenever URL filters change (or the user taps "Try again") ───────
  // No ref guard here: it breaks React Strict Mode's mount → cleanup → remount
  // cycle in dev and leaves the skeleton on screen forever.
  const fetchKey = JSON.stringify(apiFilters);
  useEffect(() => {
    setPage(1);

    let cancelled = false;
    setLoading(true);
    setError(false);

    propertyService
      .getProperties(apiFilters)
      .then((data) => {
        if (cancelled) return;
        setAllProperties(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (cancelled) return;
        setAllProperties([]);
        setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchKey, reloadCount]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── client-side filter pass (handles filters the API can't express) ────────
  const clientFiltered = useMemo(() => {
    const purpose = searchParams.get("purpose");
    const furnishing = searchParams.get("furnishing");
    const parking = searchParams.get("parking");
    const security = searchParams.get("security");
    const swimmingPool = searchParams.get("swimmingPool");
    const airConditioning = searchParams.get("airConditioning");
    const verifiedOnly = searchParams.get("verifiedProperty");
    const bedroomsParam = searchParams.get("bedrooms");

    return allProperties.filter((p) => {
      const amenities = p.amenities ?? [];

      if (purpose === "rent" && p.listingIntent === "SALE") return false;
      if (purpose === "sale" && p.listingIntent === "RENT") return false;

      if (bedroomsParam === "4+ Bedrooms" && p.bedrooms < 4) return false;

      if (furnishing && furnishing !== "Any") {
        const map: Record<string, string> = {
          Furnished: "FURNISHED",
          Unfurnished: "UNFURNISHED",
          "Semi-Furnished": "SEMI_FURNISHED",
        };
        if (p.furnishing !== map[furnishing]) return false;
      }

      if (parking === "true" && !amenities.includes("Parking")) return false;
      if (security === "true" && !amenities.includes("Security")) return false;
      if (swimmingPool === "true" && !amenities.includes("Swimming Pool")) return false;
      if (airConditioning === "true" && !amenities.includes("Air Conditioning")) return false;
      if (verifiedOnly === "true" && p.status !== "VERIFIED") return false;

      return true;
    });
  }, [allProperties, searchParams]);

  const sorted = useMemo(
    () => sortProperties(clientFiltered, sortKey),
    [clientFiltered, sortKey],
  );

  const hasFilters = searchParams.toString() !== "";
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paginated = sorted.slice(0, page * PAGE_SIZE);
  const hasMore = page < totalPages;

  const handleSortChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setSortKey(e.target.value as SortKey);
      setPage(1);
    },
    [],
  );

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <section className="w-full min-w-0">

      {/* toolbar: count + sort */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#666666]">
          {loading ? (
            <span className="inline-block h-4 w-32 animate-pulse rounded bg-[#EAEAEA]" />
          ) : error ? null : (
            <>
              Showing{" "}
              <span className="font-semibold text-[#2E2E2E]">{sorted.length}</span>{" "}
              {sorted.length === 1 ? "property" : "properties"}
            </>
          )}
        </p>

        <div className="relative">
          <select
            value={sortKey}
            onChange={handleSortChange}
            aria-label="Sort properties"
            className="h-9 appearance-none rounded-[7px] border border-[#D9D9D9] bg-white pl-3 pr-8 text-xs font-medium text-[#2E2E2E] outline-none focus-visible:ring-2 focus-visible:ring-[#1E5A4F] sm:text-sm"
          >
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low → High</option>
            <option value="price-desc">Price: High → Low</option>
            <option value="beds-asc">Fewest Beds First</option>
          </select>
          <img
            src="/dropdown.svg"
            alt=""
            className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2"
          />
        </div>
      </div>

      {/* loading */}
      {loading && (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {/* error */}
      {!loading && error && (
        <div className="flex min-h-60 flex-col items-center justify-center rounded-[10px] border border-dashed border-[#F0D9A8] bg-[#FFF6D9] px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-[#2E2E2E]">
            We couldn&apos;t load properties
          </h2>
          <p className="mt-2 max-w-xs text-sm text-[#666666]">
            Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => setReloadCount((n) => n + 1)}
            className="mt-5 rounded-[8px] bg-[#1E5A4F] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#1E5A4F]"
          >
            Try again
          </button>
        </div>
      )}

      {/* results */}
      {!loading && !error && sorted.length > 0 && (
        <>
          <div className="flex flex-col gap-3">
            {paginated.map((property) => (
              <PropertyCard key={property.id} {...propertyToCardProps(property)} />
            ))}
          </div>

          {hasMore && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                className="rounded-[8px] border border-[#1E5A4F] px-6 py-2.5 text-sm font-medium text-[#1E5A4F] transition hover:bg-[#1E5A4F] hover:text-white focus-visible:ring-2 focus-visible:ring-[#1E5A4F]"
              >
                Load more ({sorted.length - paginated.length} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {/* empty */}
      {!loading && !error && sorted.length === 0 && (
        <div className="flex min-h-60 flex-col items-center justify-center rounded-[10px] border border-dashed border-[#D9D9D9] bg-[#FAFAF8] px-6 py-12 text-center">
          <img src="/location.svg" alt="" className="mb-4 h-10 w-10 opacity-30" />
          <h2 className="text-base font-semibold text-[#2E2E2E]">
            {hasFilters ? "No properties found" : "No verified properties yet"}
          </h2>
          <p className="mt-2 max-w-xs text-sm text-[#666666]">
            {hasFilters
              ? "Try adjusting your search filters or clearing them to see all available properties."
              : "New listings appear here as soon as landlords pass verification."}
          </p>
          {!hasFilters && (
            <Link
              href="/list-property"
              className="mt-5 rounded-[8px] bg-[#F4B940] px-5 py-2.5 text-sm font-bold text-[#1E5A4F] transition hover:bg-[#e0a830]"
            >
              List your property
            </Link>
          )}
        </div>
      )}

    </section>
  );
};

export default PropertyResults;