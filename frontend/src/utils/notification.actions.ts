import type { ApiResponse } from "./auth.actions";

export type NotificationStatus = "unread" | "read";

export type NotificationType =
  | "workspace_invite"
  | "workspace_accepted"
  | "paper_added"
  | "system";

export type NotificationItem = {
  id: number;
  userId: number;
  type: NotificationType;
  status: NotificationStatus;
  title: string;
  message: string;
  link?: string | null;
  metadata?: Record<string, unknown> | null;
  readAt?: string | null;
  createdAt: string;
};

/**
 * Fetches notifications for the signed-in user from `/api/notifications`.
 */
export async function fetchNotifications(
  status?: NotificationStatus
): Promise<NotificationItem[]> {
  try {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    const res = await fetch(`/api/notifications${query}`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    if (!res.ok) return [];

    const payload = (await res.json()) as {
      ok?: boolean;
      message?: string;
      data?: NotificationItem[] | null;
    };
    if (payload.ok === false || !Array.isArray(payload.data)) return [];
    return payload.data;
  } catch {
    return [];
  }
}

/**
 * Marks a single notification as read.
 */
export async function markNotificationRead(id: number): Promise<boolean> {
  try {
    const res = await fetch(`/api/notifications/${id}/read`, {
      method: "PATCH",
      credentials: "include",
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Marks all unread notifications as read.
 */
export async function markAllNotificationsRead(): Promise<boolean> {
  try {
    const res = await fetch("/api/notifications/read-all", {
      method: "PATCH",
      credentials: "include",
    });
    return res.ok;
  } catch {
    return false;
  }
}
