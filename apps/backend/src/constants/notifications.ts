export const NOTIFICATION_TYPES = [
  "post_reaction",
  "comment_reaction",
  "comment",
  "reply",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATIONS_DEFAULT_LIMIT = 20;
export const NOTIFICATIONS_MAX_LIMIT = 50;
