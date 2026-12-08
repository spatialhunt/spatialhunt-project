/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader, Surface, Button, Textarea } from "@/component/ui/Primitives";
import { VerificationStatusBadge } from "@/component/verification/StatusBadges";
import { LoadingState, NotFoundState } from "@/component/shared/AppStates";
import { ConfirmationModal } from "@/component/shared/ConfirmationModal";
import { apiFetch, ApiError } from "@/lib/services/http";
import { describeApiError, isHttpUrl } from "@/lib/form-helpers";
import { formatNaira } from "@/lib/property-display";
import type { Verification, VerificationStatus } from "@/lib/types";

type Detail = Verification & {
  ownerIdApproved?: boolean;
  user?: { id: string; fullName: string; email: string; phone?: string | null } | null;
  property?: {
    id: string;
    title: string;
    address: string;
    city: string;
    state: string;
    price: number | string;
    photos?: { id: string; url: string; isWalkthroughVideo: boolean }[];
  } | null;
};

type Decision = Exclude<VerificationStatus, "PENDING">;

export default function AdminVerificationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [modal, setModal] = useState<Decision | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Detail>(`/api/verifications/${id}`, {}, true);
      setItem(data);
      setLoadError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setItem(null);
        setLoadError(null);
      } else {
        const d = describeApiError(err);
        setLoadError(d.network ? "Could not reach the server. Check your connection." : d.message);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function review(decision: Decision) {
    if (!item) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const updated = await apiFetch<Verification>(
        `/api/verifications/${item.id}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: decision, reviewNotes: notes.trim() || undefined }),
        },
        true,
      );
      setItem((prev) => (prev ? { ...prev, ...updated } : prev));
    } catch (err) {
      const d = describeApiError(err);
      setActionError(d.network ? "Could not reach the server. Nothing was changed." : d.message);
    } finally {
      setSubmitting(false);
      setModal(null);
    }
  }

  if (loading) return <LoadingState title="Loading verification" />;

  if (loadError) {
    return (
      <Surface className="max-w-xl border-[#F0D9A8] bg-[#FFF6D9]">
        <p className="font-semibold text-[#C58D16]">Couldn&apos;t load this verification</p>
        <p className="mt-1 text-sm text-[#777777]">{loadError}</p>
        <Link href="/admin/verifications">
          <Button variant="primary" className="mt-4">Back to queue</Button>
        </Link>
      </Surface>
    );
  }

  if (!item) {
    return (
      <NotFoundState
        title="Verification not found"
        action={
          <Link href="/admin/verifications">
            <Button variant="primary">Back to queue</Button>
          </Link>
        }
      />
    );
  }

  const isListing = item.type === "PROPERTY_WALKTHROUGH";
  const blockedByIdentity = isListing && item.ownerIdApproved === false;
  const notesOk = notes.trim().length >= 10;
  const photos = (item.property?.photos ?? []).filter(
    (p) => !p.isWalkthroughVideo && isHttpUrl(p.url),
  );

  return (
    <div>
      <PageHeader
        title="Review verification"
        description={isListing ? "Property listing" : "Landlord identity"}
        actions={<VerificationStatusBadge status={item.status} />}
      />

      <Surface className="mb-5 max-w-2xl">
        <dl className="grid gap-3 text-sm">
          <div>
            <dt className="text-xs text-[#777777]">Landlord</dt>
            <dd>
              {item.user?.fullName ?? item.userId}
              {item.user?.email ? ` · ${item.user.email}` : ""}
              {item.user?.phone ? ` · ${item.user.phone}` : ""}
            </dd>
          </div>

          {item.property && (
            <div>
              <dt className="text-xs text-[#777777]">Listing</dt>
              <dd>
                {item.property.title} — {item.property.address}, {item.property.city},{" "}
                {item.property.state} · {formatNaira(item.property.price)}
              </dd>
            </div>
          )}

          <div>
            <dt className="text-xs text-[#777777]">Submitted document</dt>
            <dd className="break-all">
              {isHttpUrl(item.documentUrl) ? (
                <a
                  href={item.documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#1E5A4F] underline"
                >
                  Open document in a new tab
                </a>
              ) : (
                <span className="text-[#B42318]">Not a web link: {item.documentUrl}</span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#777777]">Submitted</dt>
            <dd>{new Date(item.createdAt).toLocaleString()}</dd>
          </div>
        </dl>

        {photos.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {photos.slice(0, 6).map((p) => (
              <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer">
                <img src={p.url} alt="" className="h-24 w-full rounded-[7px] object-cover" />
              </a>
            ))}
          </div>
        )}
      </Surface>

      {item.status === "PENDING" && (
        <Surface className="max-w-2xl">
          {blockedByIdentity && (
            <p className="mb-4 rounded-[7px] bg-[#FFF6D9] px-3 py-2 text-sm text-[#C58D16]">
              This landlord&apos;s identity isn&apos;t approved yet. Approve their identity
              verification first, then come back to this listing.
            </p>
          )}

          <Textarea
            label="Notes for the landlord"
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="If you reject, say exactly what is missing or wrong. The landlord will see this."
          />
          <p className="mt-1 text-xs text-[#777777]">
            Required when rejecting (at least 10 characters). Optional when approving.
          </p>

          {actionError && <p className="mt-3 text-sm text-[#B42318]">{actionError}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={blockedByIdentity || submitting}
              onClick={() => setModal("APPROVED")}
            >
              Approve
            </Button>
            <Button
              variant="danger"
              disabled={!notesOk || submitting}
              onClick={() => setModal("REJECTED")}
            >
              Reject and ask for more information
            </Button>
          </div>
        </Surface>
      )}

      {item.reviewNotes && (
        <Surface className="mt-5 max-w-2xl">
          <p className="text-sm text-[#C58D16]">Review notes: {item.reviewNotes}</p>
        </Surface>
      )}

      <ConfirmationModal
        open={modal === "APPROVED"}
        title="Approve verification?"
        description="The landlord will be notified straight away."
        confirmLabel="Approve"
        loading={submitting}
        onConfirm={() => void review("APPROVED")}
        onCancel={() => setModal(null)}
      />
      <ConfirmationModal
        open={modal === "REJECTED"}
        title="Reject and ask for more information?"
        description="The landlord will see your notes and can resubmit."
        confirmLabel="Reject"
        tone="danger"
        loading={submitting}
        onConfirm={() => void review("REJECTED")}
        onCancel={() => setModal(null)}
      />
    </div>
  );
}