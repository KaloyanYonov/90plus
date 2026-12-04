import Router from "@koa/router";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  countUnreadNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationPage,
  type NotificationRow,
} from "../repositories/notifications.js";
import { encodeCursor } from "../schemas/cursor.js";
import { notificationsQuerySchema } from "../schemas/notificationSchemas.js";
import { idParamSchema } from "../schemas/params.js";
import { toAuthorResponse } from "./serializers.js";

export const notificationsRouter = new Router();

function toNotificationResponse(notification: NotificationRow) {
  return {
    id: notification.id,
    type: notification.type,
    reaction: notification.reaction,
    actor: toAuthorResponse(notification.actor),
    postId: notification.post_id,
    groupId: notification.group_id,
    commentId: notification.comment_id,
    preview: notification.preview,
    isRead: notification.read_at !== null,
    createdAt: notification.created_at.toISOString(),
  };
}

function toNotificationPageResponse(page: NotificationPage) {
  const last = page.notifications.at(-1);
  return {
    notifications: page.notifications.map(toNotificationResponse),
    nextCursor: page.hasMore && last ? encodeCursor(last) : null,
  };
}

notificationsRouter.get("/notifications", requireAuth, async (ctx) => {
  const parsed = notificationsQuerySchema.safeParse(ctx.query);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  ctx.body = toNotificationPageResponse(
    await listNotifications(ctx.state.userId, parsed.data),
  );
});

notificationsRouter.get(
  "/notifications/unread-count",
  requireAuth,
  async (ctx) => {
    ctx.body = {
      unreadCount: await countUnreadNotifications(ctx.state.userId),
    };
  },
);

notificationsRouter.post(
  "/notifications/read-all",
  requireAuth,
  async (ctx) => {
    await markAllNotificationsRead(ctx.state.userId);
    ctx.body = { unreadCount: 0 };
  },
);

notificationsRouter.post(
  "/notifications/:notificationId/read",
  requireAuth,
  async (ctx) => {
    const id = idParamSchema.safeParse(ctx.params.notificationId);
    if (
      !id.success ||
      !(await markNotificationRead(id.data, ctx.state.userId))
    ) {
      ctx.status = 404;
      ctx.body = { error: "Notification not found" };
      return;
    }

    ctx.body = {
      unreadCount: await countUnreadNotifications(ctx.state.userId),
    };
  },
);
