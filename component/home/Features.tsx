/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PropertyCover from "@/component/properties/PropertyCover";
import { propertyService } from "@/lib/services/property.service";
import { coverPhotoUrl, formatNaira, formatPeriod } from "@/lib/property-display";
import type { Property } from "@/lib/types";

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E8E8E8] bg-white">
      <div className="h-52 w-full animate-pulse bg-[#EAEAEA]" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-3/4 animate-pulse rounded bg-[#EAEAEA]" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-[#EAEAEA]" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-[#EAEAEA]" />
      </div>
    </div>
  );
}

export default function FeatureProperties() {
  const [properties, setProperties] = useState<Property[] | null>(null); // null = loading

  useEffect(() => {
    let cancelled = false;
    propertyService
      .getProperties()
      .then((data) => {
        if (!cancelled) setProperties(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setProperties([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const latest = useMemo(
    () =>
      [...(properties ?? [])]
        .sort(
          (a, b) =>
            new Date(b.createdAt ?? 0).getTime() -
            new Date(a.createdAt ?? 0).getTime(),
        )
        .slice(0, 3),
    [properties],
  );

  // Nothing to show (or the API failed): hide the whole section instead of faking it.
  if (properties !== null && latest.length === 0) return null;

  return (
    <section className="w-full bg-white">
      <div className="mx-auto w-full max-w-350 px-5 py-14 md:px-10 md:py-16 lg:px-16 lg:py-20 xl:px-20">
        <div className="mb-8 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-xl font-bold text-[#1E5A4F] sm:text-2xl">
            FEATURED PROPERTIES
          </h2>
          <Link
            href="/properties"
            className="mt-2 self-start text-sm font-semibold text-[#1E5A4F] underline underline-offset-2 hover:text-[#F4B940] sm:mt-0"
          >
            View all →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {properties === null
            ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
            : latest.map((p) => {
                const forSale = p.listingIntent === "SALE";
                const hasParking = (p.amenities ?? []).includes("Parking");
                return (
                  <Link key={p.id} href={`/properties/${p.id}`} className="group block">
                    <article className="overflow-hidden rounded-2xl border border-[#E8E8E8] bg-white shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
                      <div className="relative h-52 w-full overflow-hidden">
                        <PropertyCover
                          src={coverPhotoUrl(p)}
                          className="transition-transform duration-500 group-hover:scale-105"
                        />
                        <span
                          className={`absolute left-3 top-3 rounded-lg px-3 py-1 text-xs font-extrabold shadow ${
                            forSale ? "bg-[#F4B940] text-[#1E5A4F]" : "bg-[#1E5A4F] text-white"
                          }`}
                        >
                          {forSale ? "FOR SALE" : "FOR RENT"}
                        </span>
                        <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-[#1E5A4F] shadow">
                          <img src="/icon verify.svg" alt="" width={12} height={12} />
                          Verified
                        </span>
                      </div>
                      <div className="p-5">
                        <h3 className="truncate text-base font-extrabold text-[#2E2E2E]">{p.title}</h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#888]">
                          <img src="/maplocation.svg" alt="" width={13} height={13} />
                          {p.city}
                          {p.state ? `, ${p.state}` : ""}
                        </p>
                        <p className="mt-3 text-[1.05rem] font-extrabold text-[#1E5A4F]">
                          {formatNaira(p.price)}
                          <span className="ml-0.5 text-xs font-medium text-[#aaa]">
                            {formatPeriod(p.pricePeriod)}
                          </span>
                        </p>
                        <div className="mt-3 flex flex-wrap gap-4 border-t border-[#F5F5F5] pt-3">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#555]">
                            <img src="/bed1.svg" alt="" width={16} height={16} />
                            {p.bedrooms} {p.bedrooms === 1 ? "bed" : "beds"}
                          </span>
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#555]">
                            <img src="/bathroom1.svg" alt="" width={16} height={16} />
                            {p.bathrooms} {p.bathrooms === 1 ? "bathroom" : "bathrooms"}
                          </span>
                          {hasParking && (
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#555]">
                              <img src="/parking1.svg" alt="" width={16} height={16} />
                              Parking
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  </Link>
                );
              })}
        </div>
      </div>
    </section>
  );
}