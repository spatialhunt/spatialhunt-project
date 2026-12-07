"use client";

import { useMemo } from "react";
import Link from "next/link";
import { CompactPropertyCard } from "@/component/property/CompactPropertyCard";
import { propertyService } from "@/lib/services/property.service";
import { useLoad } from "@/lib/use-load";

const loadProperties = () => propertyService.getProperties();

/** The newest verified listings. Hidden when there are none, so it never shows made-up homes. */
export default function Recommended() {
  const { data, loading } = useLoad(loadProperties);

  const latest = useMemo(
    () =>
      [...(data ?? [])]
        .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
        .slice(0, 3),
    [data],
  );

  if (loading || latest.length === 0) return null;

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-[#2E2E2E] sm:text-lg">New on SpatialHunt</h2>
        <Link href="/properties" className="text-sm font-medium text-[#1E5A4F] hover:underline">
          View all
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {latest.map((p) => (
          <CompactPropertyCard key={p.id} property={p} />
        ))}
      </div>
    </section>
  );
}