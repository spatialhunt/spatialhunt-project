"use client";

import { useState } from "react";
import Link from "next/link";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { EmptyState, LoadingState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { Button, PageHeader, Surface } from "@/component/ui/Primitives";
import { describeApiError } from "@/lib/form-helpers";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationHref,
  notificationLabel,
} from "@/lib/notifications-client";
import { timeAgo } from "@/lib/time";
import { useAuthSession } from "@/lib/use-auth-session";
import { useLoad } from "@/lib/use-load";

export default function TenantNotificationsPage() {
  const session = useAuthSession();
  const { data, loading, error, reload, setData } = useLoad(fetchNotifications);
  const [actionError, setActionError] = useState<string | null>(null);

  function failMessage(err: unknown): string {
    const d = describeApiError(err);
    return d.network ? "Could not reach the server. Nothing was changed." : d.message;
  }

  async function markRead(id: string) {
    setActionError(null);
    setData((prev) => (prev ? prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)) : prev));
    try {
      await markNotificationRead(id);
    } catch (err) {
      setData((prev) => (prev ? prev.map((n) => (n.id === id ? { ...n, isRead: false } : n)) : prev));
      setActionError(failMessage(err));
    }
  }

  async function markAllRead() {
    setActionError(null);
    try {
      await markAllNotificationsRead();
      setData((prev) => (prev ? prev.map((n) => ({ ...n, isRead: true })) : prev));
    } catch (err) {
      setActionError(failMessage(err));
    }
  }

  const items = data ?? [];
  const unread = items.filter((n) => !n.isRead).length;

  return (
    <TenantDashboardLayout>
      <PageHeader
        title="Notifications"
        description="Updates about your messages and inspections."
        actions={
          unread > 0 ? (
            <Button variant="secondary" onClick={() => void markAllRead()}>
              Mark all as read
            </Button>
          ) : undefined
        }
      />

      {actionError && <p className="mb-4 text-sm text-[#B42318]">{actionError}</p>}

      {loading ? (
        <LoadingState title="Loading notifications" />
      ) : error ? (
        <LoadError title="Couldn't load your notifications" message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications" description="You're all caught up." />
      ) : (
        <ul className="space-y-3">
          {items.map((n) => {
            const href = session ? notificationHref(n, session.role) : null;
            return (
              <Surface key={n.id} className={n.isRead ? "opacity-70" : ""}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? "bg-[#DDDDDD]" : "bg-[#1E5A4F]"}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2E2E2E]">{n.message}</p>
                      <p className="mt-1 text-xs text-[#777777]">
                        {notificationLabel(n.type)} · {timeAgo(n.createdAt)}
                        {href && (
                          <>
                            {" · "}
                            <Link href={href} className="font-semibold text-[#1E5A4F] hover:underline">
                              View
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  {!n.isRead && (
                    <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => void markRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </div>
              </Surface>
            );
          })}
        </ul>
      )}
    </TenantDashboardLayout>
  );
}