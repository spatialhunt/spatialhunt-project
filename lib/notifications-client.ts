import { apiFetch, ApiError } from "@/lib/services/http";
import type { NotificationItem, Role } from "@/lib/types";

export function fetchNotifications() {
  return apiFetch<NotificationItem[]>("/api/notifications", {}, true);
}

async function send(url: string): Promise<void> {
  try {
    await apiFetch(url, { method: "PATCH" }, true);
  } catch (err) {
    if (err instanceof ApiError && err.status === 405) {
      await apiFetch(url, { method: "POST" }, true);
      return;
    }
    throw err;
  }
}

export const markNotificationRead = (id: string) => send(`/api/notifications/${id}/read`);
export const markAllNotificationsRead = () => send("/api/notifications/read-all");

const LABELS: Record<string, string> = {
  LISTING_SUBMITTED: "Listing",
  IDENTITY_SUBMITTED: "Verification",
  VERIFICATION_APPROVED: "Verification",
  VERIFICATION_REJECTED: "Verification",
  NEW_MESSAGE: "Message",
  INSPECTION_REQUESTED: "Inspection",
  INSPECTION_CONFIRMED: "Inspection",
  INSPECTION_DECLINED: "Inspection",
  INSPECTION_CANCELLED: "Inspection",
  INSPECTION_COMPLETED: "Inspection",
  PASSWORD_CHANGED: "Security",
};

export function notificationLabel(type: string): string {
  return LABELS[type] ?? "Update";
}

/** Where a notification should take the person, or null if it has no page. */
export function notificationHref(n: NotificationItem, role: Role): string | null {
  switch (n.type) {
    case "LISTING_SUBMITTED":
      return role === "LANDLORD" && n.relatedId ? `/landlord/listings/${n.relatedId}` : null;
    case "IDENTITY_SUBMITTED":
    case "VERIFICATION_APPROVED":
    case "VERIFICATION_REJECTED":
      return role === "LANDLORD" ? "/landlord/verification/status" : null;
    case "NEW_MESSAGE": {
      if (!n.relatedId) return null;
      if (role === "LANDLORD") return `/landlord/messages/${n.relatedId}`;
      if (role === "TENANT") return `/dashboard/tenant/messages/${n.relatedId}`;
      return null;
    }
    case "INSPECTION_REQUESTED":
    case "INSPECTION_CONFIRMED":
    case "INSPECTION_DECLINED":
    case "INSPECTION_CANCELLED":
    case "INSPECTION_COMPLETED": {
      if (!n.relatedId) return null;
      if (role === "LANDLORD") return `/landlord/inspections/${n.relatedId}`;
      if (role === "TENANT") return `/dashboard/tenant/inspections/${n.relatedId}`;
      return null;
    }
    default:
      return null;
  }
}