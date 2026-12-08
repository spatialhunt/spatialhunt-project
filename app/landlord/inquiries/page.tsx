"use client";

import Link from "next/link";
import { PageHeader, Surface } from "@/component/ui/Primitives";
import { LoadingState, EmptyState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { messagingService } from "@/lib/services/messaging.service";
import { useLoad } from "@/lib/use-load";
import { timeAgo } from "@/lib/time";

const loadInquiries = () => messagingService.getConversations();

export default function LandlordInquiriesPage() {
  const { data, loading, error, reload } = useLoad(loadInquiries);

  if (loading) return <LoadingState title="Loading inquiries" />;
  if (error) {
    return <LoadError title="Couldn't load your inquiries" message={error} onRetry={reload} />;
  }

  const inquiries = [...(data ?? [])].sort(
    (a, b) => new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime(),
  );

  return (
    <div>
      <PageHeader
        title="Inquiries"
        description="Tenant questions routed through in-app messaging."
      />

      {inquiries.length === 0 ? (
        <EmptyState
          title="No inquiries yet"
          description="When tenants message you about a listing, conversations appear here."
        />
      ) : (
        <div className="space-y-3">
          {inquiries.map((c) => (
            <Surface key={c.id}>
              <Link href={`/landlord/inquiries/${c.id}`} className="block hover:opacity-90">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#2E2E2E]">{c.counterpartName ?? "Tenant"}</p>
                    {c.propertyTitle && <p className="text-sm text-[#1E5A4F]">{c.propertyTitle}</p>}
                    {c.lastMessage && (
                      <p className="mt-2 truncate text-sm text-[#777777]">{c.lastMessage}</p>
                    )}
                    {c.updatedAt && (
                      <p className="mt-1 text-xs text-[#999999]">{timeAgo(c.updatedAt)}</p>
                    )}
                  </div>
                  {(c.unreadCount ?? 0) > 0 && (
                    <span className="shrink-0 rounded-full bg-[#F4B942] px-2 py-0.5 text-xs font-bold text-[#1E5A4F]">
                      {c.unreadCount} new
                    </span>
                  )}
                </div>
              </Link>
            </Surface>
          ))}
        </div>
      )}
    </div>
  );
}