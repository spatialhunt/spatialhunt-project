"use client";

import Link from "next/link";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { EmptyState, LoadingState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { Button, PageHeader, Surface } from "@/component/ui/Primitives";
import { messagingService } from "@/lib/services/messaging.service";
import { useLoad } from "@/lib/use-load";
import { timeAgo } from "@/lib/time";

const loadEnquiries = () => messagingService.getConversations();

export default function EnquiriesPage() {
  const { data, loading, error, reload } = useLoad(loadEnquiries);
  const enquiries = [...(data ?? [])].sort(
    (a, b) => new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime(),
  );

  return (
    <TenantDashboardLayout>
      <PageHeader
        title="My Enquiries"
        description="Every landlord you've contacted about a property."
      />

      {loading ? (
        <LoadingState title="Loading your enquiries" />
      ) : error ? (
        <LoadError title="Couldn't load your enquiries" message={error} onRetry={reload} />
      ) : enquiries.length === 0 ? (
        <EmptyState
          title="No enquiries yet"
          description="Message a landlord from any property page and the conversation shows up here."
          action={
            <Link href="/properties">
              <Button variant="primary">Find a home</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {enquiries.map((c) => {
            const waiting = c.lastMessageFromSelf === true;
            const unread = (c.unreadCount ?? 0) > 0;
            return (
              <Surface key={c.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-[#2E2E2E]">
                      {c.propertyTitle ?? "Property"}
                    </p>
                    <p className="text-sm text-[#777777]">
                      Landlord: {c.counterpartName ?? "Landlord"}
                      {c.updatedAt ? ` · ${timeAgo(c.updatedAt)}` : ""}
                    </p>
                    {c.lastMessage && (
                      <p className="mt-1 truncate text-sm text-[#555555]">
                        {waiting ? "You: " : ""}
                        {c.lastMessage}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {unread ? (
                      <span className="rounded-[5px] bg-[#F4B942] px-2.5 py-1 text-xs font-bold text-[#1E5A4F]">
                        {c.unreadCount} new
                      </span>
                    ) : (
                      <span
                        className={`rounded-[5px] px-2.5 py-1 text-xs font-semibold ${
                          waiting ? "bg-[#FFF6D9] text-[#C99A20]" : "bg-[#DDF2E4] text-[#378653]"
                        }`}
                      >
                        {waiting ? "Awaiting response" : "Responded"}
                      </span>
                    )}
                    <Link href={`/dashboard/tenant/messages/${c.id}`}>
                      <Button variant="secondary">Open chat</Button>
                    </Link>
                    <Link href={`/properties/${c.propertyId}`}>
                      <Button variant="ghost">View listing</Button>
                    </Link>
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      )}
    </TenantDashboardLayout>
  );
}