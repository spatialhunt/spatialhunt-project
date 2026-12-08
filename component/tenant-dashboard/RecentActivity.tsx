"use client";

import Image from "next/image";
import Link from "next/link";
import { fetchNotifications, notificationHref } from "@/lib/notifications-client";
import { timeAgo } from "@/lib/time";
import { useAuthSession } from "@/lib/use-auth-session";
import { useLoad } from "@/lib/use-load";

function iconFor(type: string): string {
  if (type === "NEW_MESSAGE") return "/messages3.svg";
  if (type.startsWith("INSPECTION_")) return "/akar-icons_schedule.svg";
  return "/notification.svg";
}

export default function RecentActivity() {
  const session = useAuthSession();
  const { data, loading, error, reload } = useLoad(fetchNotifications);

  const items = [...(data ?? [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  return (
    <section className="rounded-[8px] border border-[#EEEEEE] bg-[#FAFAF8] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-[#2E2E2E]">Recent activity</h2>
        <Link href="/dashboard/tenant/notifications" className="text-sm font-medium text-[#1E5A4F] hover:underline">
          View all
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-[#777777]">Loading…</p>
      ) : error ? (
        <p className="text-sm text-[#777777]">
          Couldn&apos;t load your activity.{" "}
          <button type="button" onClick={reload} className="font-semibold text-[#1E5A4F] underline">
            Try again
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#777777]">Messages and inspection updates will appear here.</p>
      ) : (
        <ul>
          {items.map((n) => {
            const href = (session && notificationHref(n, session.role)) || "/dashboard/tenant/notifications";
            return (
              <li key={n.id} className="border-b border-[#F0F0F0] last:border-0">
                <Link href={href} className="flex items-start gap-3 py-3 transition hover:opacity-80">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF3F0]">
                    <Image src={iconFor(n.type)} alt="" width={16} height={16} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${n.isRead ? "text-[#555555]" : "font-semibold text-[#2E2E2E]"}`}>
                      {n.message}
                    </span>
                    <span className="mt-0.5 block text-xs text-[#999999]">{timeAgo(n.createdAt)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}