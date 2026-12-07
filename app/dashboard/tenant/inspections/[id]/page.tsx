"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { LoadingState, NotFoundState } from "@/component/shared/AppStates";
import { ConfirmationModal } from "@/component/shared/ConfirmationModal";
import { LoadError } from "@/component/shared/LoadError";
import { Button, PageHeader, Surface } from "@/component/ui/Primitives";
import { InspectionStatusBadge } from "@/component/verification/StatusBadges";
import { describeApiError } from "@/lib/form-helpers";
import { ApiError } from "@/lib/services/http";
import { inspectionService } from "@/lib/services/inspection.service";
import { formatDateTime } from "@/lib/time";
import { useLoad } from "@/lib/use-load";

const NEXT_STEP: Record<string, string> = {
  REQUESTED: "Waiting for the landlord to accept or decline. You'll get a notification.",
  RESCHEDULED: "Waiting for the landlord to accept or decline. You'll get a notification.",
  CONFIRMED: "The landlord accepted this viewing. Message them if you need to coordinate.",
  COMPLETED: "This viewing has been marked complete.",
  DECLINED: "This inspection was cancelled. You can request another time from the listing.",
};

export default function TenantInspectionDetailPage() {
  const { id } = useParams<{ id: string }>();

  const load = useCallback(async () => {
    const all = await inspectionService.getMine();
    const found = all.find((b) => b.id === id);
    if (!found) throw new ApiError("Inspection not found", 404);
    return found;
  }, [id]);

  const { data: booking, loading, error, notFound, reload, setData } = useLoad(load);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function cancel() {
    if (!booking) return;
    setCancelling(true);
    setActionError(null);
    try {
      const updated = await inspectionService.updateStatus(booking.id, "DECLINED");
      setData((prev) => (prev ? { ...prev, ...updated, property: updated.property ?? prev.property } : updated));
    } catch (err) {
      const d = describeApiError(err);
      setActionError(d.network ? "Could not reach the server. Nothing was changed." : d.message);
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  }

  let body;
  if (loading) {
    body = <LoadingState title="Loading inspection" />;
  } else if (error) {
    body = <LoadError title="Couldn't load this inspection" message={error} onRetry={reload} />;
  } else if (notFound || !booking) {
    body = (
      <NotFoundState
        title="Inspection not found"
        action={
          <Link href="/dashboard/tenant/inspections">
            <Button variant="primary">Back to inspections</Button>
          </Link>
        }
      />
    );
  } else {
    const p = booking.property;
    const open =
      booking.status === "REQUESTED" || booking.status === "CONFIRMED" || booking.status === "RESCHEDULED";
    body = (
      <>
        <PageHeader
          title="Inspection"
          description={p?.title ?? "Property"}
          actions={<InspectionStatusBadge status={booking.status} />}
        />

        <Surface className="mb-5">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#777777]">When</dt>
              <dd className="font-medium text-[#2E2E2E]">{formatDateTime(booking.scheduledAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#777777]">Where</dt>
              <dd className="font-medium text-[#2E2E2E]">
                {[p?.address, p?.city, p?.state].filter(Boolean).join(", ") || "—"}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-[#555555]">{NEXT_STEP[booking.status] ?? ""}</p>
          {p?.id && (
            <Link href={`/properties/${p.id}`} className="mt-3 inline-block text-sm font-semibold text-[#1E5A4F] hover:underline">
              View the listing →
            </Link>
          )}
        </Surface>

        {open && (
          <Surface>
            <h2 className="mb-2 font-semibold text-[#2E2E2E]">Need to change the time?</h2>
            <p className="mb-4 text-sm text-[#777777]">
              Cancel this request, then ask for a new time from the listing.
            </p>
            {actionError && <p className="mb-3 text-sm text-[#B42318]">{actionError}</p>}
            <Button variant="danger" onClick={() => setConfirmCancel(true)}>
              Cancel inspection
            </Button>
          </Surface>
        )}

        <ConfirmationModal
          open={confirmCancel}
          title="Cancel this inspection?"
          description="The landlord will be told. You can request another time afterwards."
          confirmLabel="Cancel inspection"
          tone="danger"
          loading={cancelling}
          onConfirm={() => void cancel()}
          onCancel={() => setConfirmCancel(false)}
        />
      </>
    );
  }

  return <TenantDashboardLayout>{body}</TenantDashboardLayout>;
}