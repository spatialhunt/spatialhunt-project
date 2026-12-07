"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, Surface, Button } from "@/component/ui/Primitives";
import { VerificationStatusBadge } from "@/component/verification/StatusBadges";
import { LoadingState, EmptyState } from "@/component/shared/AppStates";
import { apiFetch } from "@/lib/services/http";
import { describeApiError } from "@/lib/form-helpers";
import type { Verification } from "@/lib/types";

type Item = Verification & { property?: { id: string; title: string } | null };

export default function VerificationStatusPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Item[]>("/api/verifications/mine", {}, true);
      const list = Array.isArray(data) ? data : [];
      setItems(
        [...list].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
      );
      setError(null);
    } catch (err) {
      const d = describeApiError(err);
      setError(
        d.network ? "Could not reach the server. Check your connection and try again." : d.message,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  function retry() {
    setLoading(true);
    setError(null);
    void load();
  }

  if (loading) return <LoadingState title="Loading verification status" />;

  return (
    <div>
      <PageHeader
        title="Verification status"
        description="Track your submission reviews."
        actions={
          <Link href="/landlord/verification">
            <Button variant="secondary">Start new verification</Button>
          </Link>
        }
      />

      {error ? (
        <Surface className="max-w-xl border-[#F0D9A8] bg-[#FFF6D9]">
          <p className="font-semibold text-[#C58D16]">Couldn&apos;t load your verifications</p>
          <p className="mt-1 text-sm text-[#777777]">{error}</p>
          <Button variant="primary" className="mt-4" onClick={retry}>
            Try again
          </Button>
        </Surface>
      ) : items.length === 0 ? (
        <EmptyState
          title="No verifications yet"
          description="Submit your identity details to get verified, then submit your listings for review."
          action={
            <Link href="/landlord/verification">
              <Button variant="primary">Begin verification</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((v) => {
            const isListing = v.type === "PROPERTY_WALKTHROUGH";
            return (
              <Surface key={v.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#2E2E2E]">
                      {isListing
                        ? `Listing: ${v.property?.title ?? "Property"}`
                        : "Identity verification"}
                    </p>
                    <p className="mt-1 text-xs text-[#777777]">
                      Submitted {new Date(v.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <VerificationStatusBadge status={v.status} />
                </div>

                {v.status === "PENDING" && (
                  <p className="mt-3 text-sm text-[#777777]">
                    Our team is reviewing this. You&apos;ll get a notification as soon as there is
                    an update.
                  </p>
                )}

                {v.status === "APPROVED" && (
                  <p className="mt-3 text-sm text-[#117E25]">
                    {isListing
                      ? "Approved. Your listing is now visible to tenants."
                      : "Approved. You can now submit listings for review."}
                  </p>
                )}

                {v.status === "REJECTED" && (
                  <div className="mt-3 rounded-[7px] bg-[#FFF6D9] p-3">
                    <p className="text-sm font-semibold text-[#C58D16]">What we need from you</p>
                    <p className="mt-1 text-sm text-[#555555]">
                      {v.reviewNotes ?? "Please contact support for details."}
                    </p>
                    <Link
                      href={
                        isListing && v.propertyId
                          ? `/landlord/listings/${v.propertyId}/edit`
                          : "/landlord/verification/resubmit"
                      }
                      className="mt-3 inline-block"
                    >
                      <Button variant="amber">
                        {isListing ? "Update listing and resubmit" : "Resubmit"}
                      </Button>
                    </Link>
                  </div>
                )}
              </Surface>
            );
          })}
        </div>
      )}
    </div>
  );
}