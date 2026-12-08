/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, Surface, Button } from "@/component/ui/Primitives";
import { VerificationStatusBadge } from "@/component/verification/StatusBadges";
import { LoadingState, EmptyState } from "@/component/shared/AppStates";
import { apiFetch } from "@/lib/services/http";
import { describeApiError } from "@/lib/form-helpers";
import type { Verification } from "@/lib/types";

type QueueItem = Verification & {
  user?: { id: string; fullName: string; email: string } | null;
  property?: { id: string; title: string; city: string } | null;
};

export default function AdminVerificationsPage() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<QueueItem[]>("/api/verifications/pending", {}, true);
      setItems(Array.isArray(data) ? data : []);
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
    void load();
  }, [load]);

  function retry() {
    setLoading(true);
    setError(null);
    void load();
  }

  if (loading) return <LoadingState title="Loading verification queue" />;

  return (
    <div>
      <PageHeader
        title="Verifications"
        description="Landlord identity checks and property listings waiting for review, oldest first."
      />

      {error ? (
        <Surface className="max-w-xl border-[#F0D9A8] bg-[#FFF6D9]">
          <p className="font-semibold text-[#C58D16]">Couldn&apos;t load the queue</p>
          <p className="mt-1 text-sm text-[#777777]">{error}</p>
          <Button variant="primary" className="mt-4" onClick={retry}>
            Try again
          </Button>
        </Surface>
      ) : items.length === 0 ? (
        <EmptyState
          title="Nothing waiting for review"
          description="New landlord identity checks and listing submissions will appear here."
        />
      ) : (
        <Surface className="overflow-x-auto p-0">
          <table className="w-full min-w-180 text-left text-sm">
            <thead>
              <tr className="border-b border-[#EEEEEE] bg-white text-xs text-[#777777]">
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Landlord</th>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Review</th>
              </tr>
            </thead>
            <tbody>
              {items.map((v) => (
                <tr key={v.id} className="border-b border-[#EEEEEE]">
                  <td className="px-4 py-3">
                    {v.type === "LANDLORD_ID" ? "Identity" : "Listing"}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#2E2E2E]">{v.user?.fullName ?? "Unknown"}</p>
                    <p className="text-xs text-[#777777]">{v.user?.email ?? v.userId}</p>
                  </td>
                  <td className="px-4 py-3 text-[#555555]">
                    {v.property ? `${v.property.title} (${v.property.city})` : "—"}
                  </td>
                  <td className="px-4 py-3">{new Date(v.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <VerificationStatusBadge status={v.status} />
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/verifications/${v.id}`}
                      className="font-semibold text-[#1E5A4F] hover:underline"
                    >
                      Open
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