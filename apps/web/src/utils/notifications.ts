import type { Notification } from "../services/notifications";

export function notificationAction(
  notification: Pick<Notification, "type" | "reaction">,
): string {
  const verb = notification.reaction === "dislike" ? "disliked" : "liked";
  switch (notification.type) {
    case "post_reaction":
      return `${verb} your post`;
    case "comment_reaction":
      return `${verb} your comment`;
    case "comment":
      return "commented on your post";
    case "reply":
      return "replied to your comment";
  }
}

export type NotificationKind = "like" | "dislike" | "comment";

export function notificationKind(
  notification: Pick<Notification, "type" | "reaction">,
): NotificationKind {
  if (notification.type === "comment" || notification.type === "reply")
    return "comment";
  return notification.reaction === "dislike" ? "dislike" : "like";
}

export function notificationPath(
  notification: Pick<Notification, "postId" | "groupId">,
): string {
  return notification.groupId === null
    ? `/posts/${notification.postId}`
    : `/groups/${notification.groupId}/posts/${notification.postId}`;
}

export function unreadBadgeLabel(count: number): string {
  return count > 9 ? "9+" : String(count);
}
