"use client";

import Link from "next/link";
import { messagingService } from "@/lib/services/messaging.service";
import { timeAgo } from "@/lib/time";
import { useLoad } from "@/lib/use-load";

const loadEnquiries = () => messagingService.getConversations();

export default function MyEnquiry() {
  const { data, loading, error, reload } = useLoad(loadEnquiries);

  const recent = [...(data ?? [])]
    .sort((a, b) => new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime())
    .slice(0, 3);

  return (
    <section className="rounded-[8px] border border-[#EEEEEE] bg-[#FAFAF8]">
      <div className="flex items-center justify-between gap-3 border-b border-[#EEEEEE] px-4 py-3">
        <h2 className="text-base font-bold text-[#2E2E2E]">Recent enquiries</h2>
        <Link href="/dashboard/tenant/enquiries" className="text-sm font-medium text-[#1E5A4F] hover:underline">
          View all
        </Link>
      </div>

      <div className="px-4 py-2">
        {loading ? (
          <p className="py-4 text-sm text-[#777777]">Loading…</p>
        ) : error ? (
          <p className="py-4 text-sm text-[#777777]">
            Couldn&apos;t load your enquiries.{" "}
            <button type="button" onClick={reload} className="font-semibold text-[#1E5A4F] underline">
              Try again
            </button>
          </p>
        ) : recent.length === 0 ? (
          <p className="py-4 text-sm text-[#777777]">
            You haven&apos;t contacted a landlord yet.{" "}
            <Link href="/properties" className="font-semibold text-[#1E5A4F] underline">
              Find a home
            </Link>
          </p>
        ) : (
          <ul>
            {recent.map((c) => {
              const waiting = c.lastMessageFromSelf === true;
              const unread = (c.unreadCount ?? 0) > 0;
              return (
                <li key={c.id} className="border-b border-[#F0F0F0] last:border-0">
                  <Link
                    href={`/dashboard/tenant/messages/${c.id}`}
                    className="flex items-center justify-between gap-3 py-3 transition hover:opacity-80"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[#2E2E2E]">
                        {c.propertyTitle ?? "Property"}
                      </span>
                      <span className="block truncate text-xs text-[#777777]">
                        Landlord: {c.counterpartName ?? "Landlord"}
                        {c.updatedAt ? ` · ${timeAgo(c.updatedAt)}` : ""}
                      </span>
                    </span>
                    {unread ? (
                      <span className="shrink-0 rounded-[5px] bg-[#F4B942] px-2 py-1 text-xs font-bold text-[#1E5A4F]">
                        {c.unreadCount} new
                      </span>
                    ) : (
                      <span
                        className={`shrink-0 rounded-[5px] px-2 py-1 text-xs font-semibold ${
                          waiting ? "bg-[#FFF6D9] text-[#C99A20]" : "bg-[#DDF2E4] text-[#378653]"
                        }`}
                      >
                        {waiting ? "Awaiting response" : "Responded"}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}