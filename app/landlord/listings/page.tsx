/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, Surface, Button } from "@/component/ui/Primitives";
import { PropertyStatusBadge } from "@/component/verification/StatusBadges";
import { LoadingState, EmptyState } from "@/component/shared/AppStates";
import { ConfirmationModal } from "@/component/shared/ConfirmationModal";
import { propertyService } from "@/lib/services/property.service";
import { describeApiError } from "@/lib/form-helpers";
import { formatNaira, formatPeriod } from "@/lib/property-display";
import type { Property } from "@/lib/types";

export default function LandlordListingsPage() {
  const [listings, setListings] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await propertyService.getMine();
      setListings(Array.isArray(data) ? data : []);
      setLoadError(null);
    } catch (err) {
      const d = describeApiError(err);
      setLoadError(
        d.network ? "Could not reach the server. Check your connection and try again." : d.message,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function retry() {
    setLoading(true);
    setLoadError(null);
    void load();
  }

  async function deactivate(id: string) {
    setBusy(true);
    setActionError(null);
    try {
      await propertyService.update(id, { status: "DRAFT" });
      setListings((prev) => prev.map((p) => (p.id === id ? { ...p, status: "DRAFT" } : p)));
    } catch (err) {
      const d = describeApiError(err);
      setActionError(
        d.network ? "Could not reach the server. The listing was not changed." : d.message,
      );
    } finally {
      setBusy(false);
      setDeactivateId(null);
    }
  }

  if (loading) return <LoadingState title="Loading listings" />;

  return (
    <div>
      <PageHeader
        title="My listings"
        description="Manage properties, verification, and visibility."
        actions={
          <Link href="/landlord/listings/new">
            <Button variant="amber">Add listing</Button>
          </Link>
        }
      />

      {actionError && <p className="mb-4 text-sm text-[#B42318]">{actionError}</p>}

      {loadError ? (
        <Surface className="max-w-xl border-[#F0D9A8] bg-[#FFF6D9]">
          <p className="font-semibold text-[#C58D16]">Couldn&apos;t load your listings</p>
          <p className="mt-1 text-sm text-[#777777]">{loadError}</p>
          <Button variant="primary" className="mt-4" onClick={retry}>
            Try again
          </Button>
        </Surface>
      ) : listings.length === 0 ? (
        <EmptyState
          title="No listings yet"
          description="Create your first property listing to start receiving inquiries."
          action={
            <Link href="/landlord/listings/new">
              <Button variant="primary">Create listing</Button>
            </Link>
          }
        />
      ) : (
        <Surface className="overflow-x-auto p-0">
          <table className="w-full min-w-160 text-left text-sm">
            <thead>
              <tr className="border-b border-[#EEEEEE] bg-white text-xs text-[#777777]">
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((p) => (
                <tr key={p.id} className="border-b border-[#EEEEEE]">
                  <td className="px-4 py-3 font-medium text-[#2E2E2E]">{p.title}</td>
                  <td className="px-4 py-3 text-[#777777]">
                    {p.city}, {p.state}
                  </td>
                  <td className="px-4 py-3">
                    {formatNaira(p.price)}
                    <span className="text-xs text-[#999999]">{formatPeriod(p.pricePeriod)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <PropertyStatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/landlord/listings/${p.id}`}>
                        <Button variant="ghost" className="px-2! py-1! text-xs">View</Button>
                      </Link>
                      {p.status === "REJECTED" ? (
                        <Link href={`/landlord/listings/${p.id}/edit`}>
                          <Button variant="amber" className="px-2! py-1! text-xs">Fix and resubmit</Button>
                        </Link>
                      ) : (
                        <Link href={`/landlord/listings/${p.id}/edit`}>
                          <Button variant="ghost" className="px-2! py-1! text-xs">
                            {p.status === "DRAFT" ? "Continue" : "Edit"}
                          </Button>
                        </Link>
                      )}
                      {p.status === "VERIFIED" && (
                        <>
                          <Link href={`/properties/${p.id}`} target="_blank">
                            <Button variant="ghost" className="px-2! py-1! text-xs">Preview</Button>
                          </Link>
                          <Button
                            variant="ghost"
                            className="px-2! py-1! text-xs text-[#C58D16]"
                            onClick={() => setDeactivateId(p.id)}
                          >
                            Deactivate
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}

      <ConfirmationModal
        open={!!deactivateId}
        title="Deactivate listing?"
        description="This hides the listing from search. To list it again you'll need to resubmit it for review."
        confirmLabel="Deactivate"
        tone="danger"
        loading={busy}
        onConfirm={() => deactivateId && void deactivate(deactivateId)}
        onCancel={() => setDeactivateId(null)}
      />
    </div>
  );
}