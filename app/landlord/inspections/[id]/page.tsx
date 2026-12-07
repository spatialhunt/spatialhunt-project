"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader, Surface, Button } from "@/component/ui/Primitives";
import { InspectionStatusBadge } from "@/component/verification/StatusBadges";
import { LoadingState, NotFoundState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { inspectionService } from "@/lib/services/inspection.service";
import { ApiError } from "@/lib/services/http";
import { describeApiError } from "@/lib/form-helpers";
import { useLoad } from "@/lib/use-load";
import type { BookingStatus } from "@/lib/types";

export default function InspectionDetailPage() {
  const { id } = useParams<{ id: string }>();

  const load = useCallback(async () => {
    const all = await inspectionService.getLandlord();
    const found = all.find((b) => b.id === id);
    if (!found) throw new ApiError("Inspection not found", 404);
    return found;
  }, [id]);

  const { data: booking, loading, error, notFound, reload, setData } = useLoad(load);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function updateStatus(status: BookingStatus) {
    if (!booking) return;
    setUpdating(true);
    setActionError(null);
    try {
      const updated = await inspectionService.updateStatus(booking.id, status);
      setData((prev) =>
        prev ? { ...prev, ...updated, property: updated.property ?? prev.property } : updated,
      );
    } catch (err) {
      const d = describeApiError(err);
      setActionError(d.network ? "Could not reach the server. Nothing was changed." : d.message);
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <LoadingState title="Loading inspection" />;
  if (error) return <LoadError title="Couldn't load this inspection" message={error} onRetry={reload} />;
  if (notFound || !booking) {
    return (
      <NotFoundState
        title="Inspection not found"
        action={
          <Link href="/landlord/inspections">
            <Button variant="primary">Back to inspections</Button>
          </Link>
        }
      />
    );
  }

  const needsResponse = booking.status === "REQUESTED" || booking.status === "RESCHEDULED";
  const confirmed = booking.status === "CONFIRMED";

  return (
    <div>
      <PageHeader
        title="Inspection request"
        description={booking.property?.title ?? "Property"}
        actions={<InspectionStatusBadge status={booking.status} />}
      />

      <Surface className="mb-5">
        {booking.tenantName && (
           <p className="mb-2 text-sm text-[#777777]">
            Requested by: <strong className="text-[#2E2E2E]">{booking.tenantName}</strong>
           </p>
        )}
        <p className="text-sm text-[#777777]">
          Scheduled:{" "}
          <strong className="text-[#2E2E2E]">{new Date(booking.scheduledAt).toLocaleString()}</strong>
        </p>
      </Surface>

      <Surface>
        <h2 className="mb-4 font-semibold text-[#2E2E2E]">Actions</h2>

        {actionError && <p className="mb-3 text-sm text-[#B42318]">{actionError}</p>}

        {needsResponse && (
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" disabled={updating} onClick={() => void updateStatus("CONFIRMED")}>
              Accept
            </Button>
            <Button variant="secondary" disabled={updating} onClick={() => void updateStatus("DECLINED")}>
              Decline
            </Button>
          </div>
        )}

        {confirmed && (
          <div className="flex flex-wrap gap-2">
            <Button variant="amber" disabled={updating} onClick={() => void updateStatus("COMPLETED")}>
              Mark complete
            </Button>
            <Button variant="secondary" disabled={updating} onClick={() => void updateStatus("DECLINED")}>
              Cancel inspection
            </Button>
          </div>
        )}

        {!needsResponse && !confirmed && (
          <p className="text-sm text-[#777777]">No further action is needed for this inspection.</p>
        )}
      </Surface>
    </div>
  );
}