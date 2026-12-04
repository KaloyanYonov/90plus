import { sql, type Kysely } from "kysely";
import { db, type Database } from "../db.js";
import type { NotificationType } from "../constants/notifications.js";
import type { NotificationDraft } from "../utils/notifications.js";
import { authorColumns, toAuthor } from "./authors.js";

type Executor = Kysely<Database>;

export interface NotificationPageOptions {
  limit: number;
  cursor?: { createdAt: Date; id: number } | undefined;
}

interface ReactionSource {
  type: Extract<NotificationType, "post_reaction" | "comment_reaction">;
  actorId: number;
  postId: number;
  commentId: number | null;
}

export async function insertNotifications(
  executor: Executor,
  drafts: NotificationDraft[],
) {
  if (drafts.length === 0) return;
  await executor.insertInto("notifications").values(drafts).execute();
}

export async function upsertReactionNotification(
  executor: Executor,
  draft: NotificationDraft | null,
) {
  if (!draft) return;
  await executor
    .insertInto("notifications")
    .values(draft)
    .onConflict((conflict) =>
      conflict
        .columns(["type", "actor_id", "post_id", "comment_id"])
        .doUpdateSet({
          reaction: draft.reaction,
          read_at: null,
          created_at: sql`now()`,
        }),
    )
    .execute();
}

export async function deleteReactionNotification(
  executor: Executor,
  source: ReactionSource,
) {
  let query = executor
    .deleteFrom("notifications")
    .where("type", "=", source.type)
    .where("actor_id", "=", source.actorId)
    .where("post_id", "=", source.postId);

  query =
    source.commentId === null
      ? query.where("comment_id", "is", null)
      : query.where("comment_id", "=", source.commentId);

  await query.execute();
}

export async function listNotifications(
  recipientId: number,
  { limit, cursor }: NotificationPageOptions,
) {
  let query = db
    .selectFrom("notifications")
    .innerJoin("users", "users.id", "notifications.actor_id")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .innerJoin("posts", "posts.id", "notifications.post_id")
    .leftJoin("comments", "comments.id", "notifications.comment_id")
    .select([
      "notifications.id as id",
      "notifications.type as type",
      "notifications.reaction as reaction",
      "notifications.post_id as post_id",
      "notifications.comment_id as comment_id",
      "notifications.read_at as read_at",
      "notifications.created_at as created_at",
      "posts.group_id as group_id",
      "posts.content as post_content",
      "comments.content as comment_content",
      ...authorColumns,
    ])
    .where("notifications.recipient_id", "=", recipientId);

  if (cursor) {
    query = query.where((eb) =>
      eb.or([
        eb("notifications.created_at", "<", cursor.createdAt),
        eb.and([
          eb("notifications.created_at", "=", cursor.createdAt),
          eb("notifications.id", "<", cursor.id),
        ]),
      ]),
    );
  }

  const rows = await query
    .orderBy("notifications.created_at", "desc")
    .orderBy("notifications.id", "desc")
    .limit(limit + 1)
    .execute();

  return {
    notifications: rows.slice(0, limit).map((row) => ({
      id: row.id,
      type: row.type,
      reaction: row.reaction,
      post_id: row.post_id,
      group_id: row.group_id,
      comment_id: row.comment_id,
      preview:
        row.type === "post_reaction"
          ? row.post_content
          : (row.comment_content ?? ""),
      read_at: row.read_at,
      created_at: row.created_at,
      actor: toAuthor(row),
    })),
    hasMore: rows.length > limit,
  };
}

export type NotificationPage = Awaited<ReturnType<typeof listNotifications>>;
export type NotificationRow = NotificationPage["notifications"][number];

export async function countUnreadNotifications(recipientId: number) {
  const row = await db
    .selectFrom("notifications")
    .select((eb) => eb.fn.countAll<string>().as("count"))
    .where("recipient_id", "=", recipientId)
    .where("read_at", "is", null)
    .executeTakeFirstOrThrow();
  return Number(row.count);
}

export async function markNotificationRead(
  notificationId: number,
  recipientId: number,
) {
  const row = await db
    .updateTable("notifications")
    .set({ read_at: sql`coalesce(read_at, now())` })
    .where("id", "=", notificationId)
    .where("recipient_id", "=", recipientId)
    .returning("id")
    .executeTakeFirst();
  return row !== undefined;
}

export async function markAllNotificationsRead(recipientId: number) {
  await db
    .updateTable("notifications")
    .set({ read_at: sql`now()` })
    .where("recipient_id", "=", recipientId)
    .where("read_at", "is", null)
    .execute();
}
