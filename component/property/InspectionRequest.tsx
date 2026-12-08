/* eslint-disable react-hooks/purity */
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Input } from "@/component/ui/Primitives";
import { inspectionService } from "@/lib/services/inspection.service";
import { describeApiError } from "@/lib/form-helpers";
import { formatDateTime } from "@/lib/time";
import { useAuthSession } from "@/lib/use-auth-session";
import type { PropertyStatus } from "@/lib/types";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Value format a datetime-local input understands, in the browser's own time zone. */
function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function InspectionRequest({
  propertyId,
  ownerId,
  status,
}: {
  propertyId: string;
  ownerId?: string;
  status: PropertyStatus;
}) {
  const session = useAuthSession();
  const pathname = usePathname();
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookedFor, setBookedFor] = useState<string | null>(null);

  const limits = useMemo(() => {
    const now = Date.now();
    return { min: toLocalInput(new Date(now + HOUR)), max: toLocalInput(new Date(now + 90 * DAY)) };
  }, []);

  if (status !== "VERIFIED") return null;
  if (session && (session.role !== "TENANT" || session.userId === ownerId)) return null;

  const box = "rounded-lg border border-[#D9D9D9] bg-white p-5";

  if (!session) {
    return (
      <div className={box}>
        <h2 className="text-base font-semibold">Request an inspection</h2>
        <p className="mt-2 text-sm text-[#555555]">Log in to ask the landlord for a viewing time.</p>
        <Link href={`/login?next=${encodeURIComponent(pathname)}`}>
          <Button variant="secondary" className="mt-3 w-full">Log in to request a viewing</Button>
        </Link>
      </div>
    );
  }

  if (bookedFor) {
    return (
      <div className={box}>
        <h2 className="text-base font-semibold">Inspection requested</h2>
        <p className="mt-2 rounded-md bg-[#DDF2E4] px-3 py-2 text-sm font-semibold text-[#117E25]">
          {bookedFor}. The landlord has been notified.
        </p>
        <Link href="/dashboard/tenant/inspections">
          <Button variant="primary" className="mt-3 w-full">View my inspections</Button>
        </Link>
      </div>
    );
  }

  async function submit() {
    setError(null);
    const when = new Date(value);
    if (!value || Number.isNaN(when.getTime())) {
      setError("Choose a date and time.");
      return;
    }
    if (when.getTime() < Date.now() + HOUR) {
      setError("Pick a time at least one hour from now.");
      return;
    }
    if (when.getTime() > Date.now() + 90 * DAY) {
      setError("Pick a time within the next 90 days.");
      return;
    }

    setSubmitting(true);
    try {
      await inspectionService.create({ propertyId, scheduledAt: when.toISOString() });
      setBookedFor(formatDateTime(when));
    } catch (err) {
      const d = describeApiError(err);
      setError(d.network ? "Could not reach the server. Nothing was sent." : d.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={box}>
      <h2 className="text-base font-semibold">Request an inspection</h2>
      <p className="mt-2 text-sm text-[#555555]">
        Suggest a time to view the property. The landlord will accept or decline.
      </p>
      <div className="mt-3">
        <Input
          label="Preferred date and time"
          type="datetime-local"
          min={limits.min}
          max={limits.max}
          value={value}
          onChange={(e: { target: { value: string } }) => setValue(e.target.value)}
        />
      </div>
      {error && <p className="mt-2 text-sm text-[#B42318]">{error}</p>}
      <Button variant="amber" className="mt-3 w-full" disabled={submitting} onClick={() => void submit()}>
        {submitting ? "Sending…" : "Request inspection"}
      </Button>
    </div>
  );
}