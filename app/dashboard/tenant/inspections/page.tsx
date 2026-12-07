"use client";

import Link from "next/link";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { EmptyState, LoadingState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { Button, PageHeader, Surface } from "@/component/ui/Primitives";
import { InspectionStatusBadge } from "@/component/verification/StatusBadges";
import { inspectionService } from "@/lib/services/inspection.service";
import { useLoad } from "@/lib/use-load";
import { formatDateTime } from "@/lib/time";
import type { Booking } from "@/lib/types";

const loadInspections = () => inspectionService.getMine();

const isOpen = (b: Booking) =>
  b.status === "REQUESTED" || b.status === "CONFIRMED" || b.status === "RESCHEDULED";

function Row({ b }: { b: Booking }) {
  const p = b.property;
  return (
    <tr className="border-b border-[#EEEEEE]">
      <td className="px-4 py-3">
        <p className="font-medium text-[#2E2E2E]">{p?.title ?? "Property"}</p>
        {p?.city && <p className="text-xs text-[#777777]">{[p.address, p.city].filter(Boolean).join(", ")}</p>}
      </td>
      <td className="px-4 py-3">{formatDateTime(b.scheduledAt)}</td>
      <td className="px-4 py-3">
        <InspectionStatusBadge status={b.status} />
      </td>
      <td className="px-4 py-3">
        <Link
          href={`/dashboard/tenant/inspections/${b.id}`}
          className="text-sm font-semibold text-[#1E5A4F] hover:underline"
        >
          View
        </Link>
      </td>
    </tr>
  );
}

function Table({ title, items }: { title: string; items: Booking[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mb-6">
      <h2 className="mb-2 font-semibold text-[#2E2E2E]">{title}</h2>
      <Surface className="overflow-x-auto p-0">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#EEEEEE] bg-white text-xs text-[#777777]">
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((b) => (
              <Row key={b.id} b={b} />
            ))}
          </tbody>
        </table>
      </Surface>
    </div>
  );
}

export default function InspectionsPage() {
  const { data, loading, error, reload } = useLoad(loadInspections);
  const all = data ?? [];
  const byDate = (a: Booking, b: Booking) =>
    new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
  const upcoming = all.filter(isOpen).sort(byDate);
  const past = all.filter((b) => !isOpen(b)).sort((a, b) => byDate(b, a));

  return (
    <TenantDashboardLayout>
      <PageHeader
        title="Inspections"
        description="Viewings you've requested. The landlord accepts or declines each one."
      />

      {loading ? (
        <LoadingState title="Loading inspections" />
      ) : error ? (
        <LoadError title="Couldn't load your inspections" message={error} onRetry={reload} />
      ) : all.length === 0 ? (
        <EmptyState
          title="No inspections yet"
          description="Open a property and use “Request an inspection” to ask the landlord for a viewing time."
          action={
            <Link href="/properties">
              <Button variant="primary">Find a home</Button>
            </Link>
          }
        />
      ) : (
        <>
          <Table title="Upcoming and pending" items={upcoming} />
          <Table title="Past and cancelled" items={past} />
        </>
      )}
    </TenantDashboardLayout>
  );
}