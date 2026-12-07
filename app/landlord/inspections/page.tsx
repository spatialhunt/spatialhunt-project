"use client";

import Link from "next/link";
import { PageHeader, Surface } from "@/component/ui/Primitives";
import { InspectionStatusBadge } from "@/component/verification/StatusBadges";
import { LoadingState, EmptyState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { inspectionService } from "@/lib/services/inspection.service";
import { useLoad } from "@/lib/use-load";
import type { BookingStatus } from "@/lib/types";

const loadBookings = () => inspectionService.getLandlord();

// Requests waiting for you first, then confirmed visits, then everything else
const rank = (s: BookingStatus) =>
  s === "REQUESTED" || s === "RESCHEDULED" ? 0 : s === "CONFIRMED" ? 1 : 2;

export default function LandlordInspectionsPage() {
  const { data, loading, error, reload } = useLoad(loadBookings);

  if (loading) return <LoadingState title="Loading inspections" />;
  if (error) {
    return <LoadError title="Couldn't load your inspections" message={error} onRetry={reload} />;
  }

  const bookings = [...(data ?? [])].sort(
    (a, b) =>
      rank(a.status) - rank(b.status) ||
      new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );

  return (
    <div>
      <PageHeader
        title="Inspections"
        description="Respond to viewing requests and mark visits complete."
      />

      {bookings.length === 0 ? (
        <EmptyState
          title="No inspection requests"
          description="When tenants request viewings, they appear here for your response."
        />
      ) : (
        <Surface className="overflow-x-auto p-0">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#EEEEEE] bg-white text-xs text-[#777777]">
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Scheduled</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-b border-[#EEEEEE]">
                  <td className="px-4 py-3">{b.property?.title ?? "Property"}</td>
                  <td className="px-4 py-3">{b.tenantName ?? "Tenant"}</td>
                  <td className="px-4 py-3">{new Date(b.scheduledAt).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <InspectionStatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/landlord/inspections/${b.id}`} className="text-sm font-semibold text-[#1E5A4F] hover:underline">
                      {b.status === "REQUESTED" || b.status === "RESCHEDULED" ? "Respond" : "View"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}
    </div>
  );
}