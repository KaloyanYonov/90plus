import { db } from "../db.js";
import {
  emptyReactionCounts,
  type ReactionCounts,
  type ReactionType,
} from "../constants/reactions.js";
import { authorColumns, toAuthor, type Author } from "./authors.js";

type ReactionTable = "post_reactions" | "comment_reactions";

export interface ReactionSummary {
  counts: ReactionCounts;
  viewerReaction: ReactionType | null;
}

export type Reactor = Author & { created_at: Date };

export interface ReactorPage {
  reactors: Reactor[];
  hasMore: boolean;
}

export interface ReactorPageOptions {
  limit: number;
  cursor?: { createdAt: Date; id: number } | undefined;
}

export function emptyReactionSummary(): ReactionSummary {
  return { counts: emptyReactionCounts(), viewerReaction: null };
}

async function countByTarget(
  table: ReactionTable,
  targetColumn: "post_id" | "comment_id",
  targetIds: number[],
) {
  const counts = new Map<number, ReactionCounts>();
  if (targetIds.length === 0) return counts;

  const rows = await db
    .selectFrom(table)
    .select([
      targetColumn,
      "type",
      (eb) => eb.fn.countAll<string>().as("count"),
    ])
    .where(targetColumn, "in", targetIds)
    .groupBy([targetColumn, "type"])
    .execute();

  for (const row of rows) {
    const targetId = row[targetColumn];
    const existing = counts.get(targetId) ?? emptyReactionCounts();
    existing[row.type] = Number(row.count);
    counts.set(targetId, existing);
  }

  return counts;
}

async function findViewerReactions(
  table: ReactionTable,
  targetColumn: "post_id" | "comment_id",
  targetIds: number[],
  viewerId: number,
) {
  const viewerReactions = new Map<number, ReactionType>();
  if (targetIds.length === 0) return viewerReactions;

  const rows = await db
    .selectFrom(table)
    .select([targetColumn, "type"])
    .where(targetColumn, "in", targetIds)
    .where("user_id", "=", viewerId)
    .execute();

  for (const row of rows) viewerReactions.set(row[targetColumn], row.type);
  return viewerReactions;
}

async function summarize(
  table: ReactionTable,
  targetColumn: "post_id" | "comment_id",
  targetIds: number[],
  viewerId: number,
) {
  const [counts, viewerReactions] = await Promise.all([
    countByTarget(table, targetColumn, targetIds),
    findViewerReactions(table, targetColumn, targetIds, viewerId),
  ]);

  const summaries = new Map<number, ReactionSummary>();
  for (const targetId of targetIds) {
    summaries.set(targetId, {
      counts: counts.get(targetId) ?? emptyReactionCounts(),
      viewerReaction: viewerReactions.get(targetId) ?? null,
    });
  }

  return summaries;
}

export function summarizePostReactions(postIds: number[], viewerId: number) {
  return summarize("post_reactions", "post_id", postIds, viewerId);
}

export function summarizeCommentReactions(
  commentIds: number[],
  viewerId: number,
) {
  return summarize("comment_reactions", "comment_id", commentIds, viewerId);
}

export async function setPostReaction(
  postId: number,
  userId: number,
  type: ReactionType,
): Promise<ReactionSummary | "post-not-found"> {
  if (!(await postExists(postId))) return "post-not-found";

  await db
    .insertInto("post_reactions")
    .values({ post_id: postId, user_id: userId, type })
    .onConflict((conflict) =>
      conflict.columns(["post_id", "user_id"]).doUpdateSet({ type }),
    )
    .execute();

  return readPostReaction(postId, userId);
}

export async function clearPostReaction(postId: number, userId: number) {
  await db
    .deleteFrom("post_reactions")
    .where("post_id", "=", postId)
    .where("user_id", "=", userId)
    .execute();

  return readPostReaction(postId, userId);
}

export async function setCommentReaction(
  commentId: number,
  userId: number,
  type: ReactionType,
): Promise<ReactionSummary | "comment-not-found"> {
  if (!(await commentExists(commentId))) return "comment-not-found";

  await db
    .insertInto("comment_reactions")
    .values({ comment_id: commentId, user_id: userId, type })
    .onConflict((conflict) =>
      conflict.columns(["comment_id", "user_id"]).doUpdateSet({ type }),
    )
    .execute();

  return readCommentReaction(commentId, userId);
}

export async function clearCommentReaction(commentId: number, userId: number) {
  await db
    .deleteFrom("comment_reactions")
    .where("comment_id", "=", commentId)
    .where("user_id", "=", userId)
    .execute();

  return readCommentReaction(commentId, userId);
}

export async function listPostReactors(
  postId: number,
  type: ReactionType,
  options: ReactorPageOptions,
): Promise<ReactorPage | "post-not-found"> {
  if (!(await postExists(postId))) return "post-not-found";
  return listReactors("post_reactions", "post_id", postId, type, options);
}

export async function listCommentReactors(
  commentId: number,
  type: ReactionType,
  options: ReactorPageOptions,
): Promise<ReactorPage | "comment-not-found"> {
  if (!(await commentExists(commentId))) return "comment-not-found";
  return listReactors(
    "comment_reactions",
    "comment_id",
    commentId,
    type,
    options,
  );
}

async function listReactors(
  table: ReactionTable,
  targetColumn: "post_id" | "comment_id",
  targetId: number,
  type: ReactionType,
  { limit, cursor }: ReactorPageOptions,
): Promise<ReactorPage> {
  let query = db
    .selectFrom(table)
    .select(["user_id", "created_at"])
    .where(targetColumn, "=", targetId)
    .where("type", "=", type);

  if (cursor) {
    query = query.where((eb) =>
      eb.or([
        eb("created_at", "<", cursor.createdAt),
        eb.and([
          eb("created_at", "=", cursor.createdAt),
          eb("user_id", "<", cursor.id),
        ]),
      ]),
    );
  }

  const rows = await query
    .orderBy("created_at", "desc")
    .orderBy("user_id", "desc")
    .limit(limit + 1)
    .execute();

  return {
    reactors: await findReactors(rows.slice(0, limit)),
    hasMore: rows.length > limit,
  };
}

async function findReactors(rows: { user_id: number; created_at: Date }[]) {
  if (rows.length === 0) return [];

  const users = await db
    .selectFrom("users")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select(authorColumns)
    .where(
      "users.id",
      "in",
      rows.map((row) => row.user_id),
    )
    .execute();

  const byId = new Map(users.map((user) => [user.author_id, toAuthor(user)]));
  return rows.flatMap((row) => {
    const author = byId.get(row.user_id);
    return author ? [{ ...author, created_at: row.created_at }] : [];
  });
}

async function postExists(postId: number) {
  const post = await db
    .selectFrom("posts")
    .select("id")
    .where("id", "=", postId)
    .executeTakeFirst();
  return post !== undefined;
}

async function commentExists(commentId: number) {
  const comment = await db
    .selectFrom("comments")
    .select("id")
    .where("id", "=", commentId)
    .executeTakeFirst();
  return comment !== undefined;
}

async function readPostReaction(postId: number, viewerId: number) {
  const summaries = await summarizePostReactions([postId], viewerId);
  return summaries.get(postId) ?? emptyReactionSummary();
}

async function readCommentReaction(commentId: number, viewerId: number) {
  const summaries = await summarizeCommentReactions([commentId], viewerId);
  return summaries.get(commentId) ?? emptyReactionSummary();
}
