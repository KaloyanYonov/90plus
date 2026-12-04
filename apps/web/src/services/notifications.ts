import type { PostAuthor } from "./posts";
import type { ReactionType } from "./reactions";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export type NotificationType =
  "post_reaction" | "comment_reaction" | "comment" | "reply";

export interface Notification {
  id: number;
  type: NotificationType;
  reaction: ReactionType | null;
  actor: PostAuthor;
  postId: number;
  groupId: number | null;
  commentId: number | null;
  preview: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPage {
  notifications: Notification[];
  nextCursor: string | null;
}

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? fallback);
  }
  return (await response.json()) as T;
}

export async function fetchNotifications(
  cursor: string | null,
): Promise<NotificationPage> {
  const url = new URL(`${API_URL}/notifications`);
  if (cursor) url.searchParams.set("cursor", cursor);
  const response = await fetch(url.toString(), { credentials: "include" });
  return readJson(response, "Could not load your notifications");
}

export async function fetchUnreadCount(): Promise<number> {
  const response = await fetch(`${API_URL}/notifications/unread-count`, {
    credentials: "include",
  });
  const body = await readJson<{ unreadCount: number }>(
    response,
    "Could not load your notifications",
  );
  return body.unreadCount;
}

async function markRead(path: string): Promise<number> {
  const response = await fetch(`${API_URL}/notifications/${path}`, {
    method: "POST",
    credentials: "include",
  });
  const body = await readJson<{ unreadCount: number }>(
    response,
    "Could not mark your notifications as read",
  );
  return body.unreadCount;
}

export function markNotificationRead(id: number) {
  return markRead(`${id}/read`);
}

export function markAllNotificationsRead() {
  return markRead("read-all");
}
