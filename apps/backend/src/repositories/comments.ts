import { db } from "../db.js";
import { commentNotifications } from "../utils/notifications.js";
import { authorColumns, toAuthor, type Author } from "./authors.js";
import { insertNotifications } from "./notifications.js";
import {
  emptyReactionSummary,
  summarizeCommentReactions,
  type ReactionSummary,
} from "./reactions.js";

export interface Comment {
  id: number;
  post_id: number;
  parent_id: number | null;
  content: string;
  created_at: Date;
  author: Author;
  images: string[];
  reply_count: number;
  reactions: ReactionSummary;
}

export interface CreateCommentInput {
  postId: number;
  userId: number;
  parentId: number | null;
  content: string;
  images: string[];
}

export interface CommentPageOptions {
  viewerId: number;
  limit: number;
  cursor?: { createdAt: Date; id: number } | undefined;
}

export interface CommentPage {
  comments: Comment[];
  hasMore: boolean;
}

const commentColumns = [
  "comments.id as id",
  "comments.post_id as post_id",
  "comments.parent_id as parent_id",
  "comments.content as content",
  "comments.images as images",
  "comments.created_at as created_at",
] as const;

function selectComments() {
  return db
    .selectFrom("comments")
    .innerJoin("users", "users.id", "comments.user_id")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select([...commentColumns, ...authorColumns]);
}

export async function createComment(
  input: CreateCommentInput,
): Promise<Comment | "post-not-found" | "parent-not-found"> {
  return db.transaction().execute(async (trx) => {
    const post = await trx
      .selectFrom("posts")
      .select("user_id")
      .where("id", "=", input.postId)
      .executeTakeFirst();
    if (!post) return "post-not-found" as const;

    let parentId: number | null = null;
    let parentAuthorId: number | null = null;
    if (input.parentId !== null) {
      const parent = await trx
        .selectFrom("comments as target")
        .leftJoin("comments as above", "above.id", "target.parent_id")
        .select([
          "target.id as id",
          "target.parent_id as parent_id",
          "target.user_id as user_id",
          "above.parent_id as grandparent_id",
        ])
        .where("target.id", "=", input.parentId)
        .where("target.post_id", "=", input.postId)
        .executeTakeFirst();
      if (!parent) return "parent-not-found" as const;
      parentId = parent.grandparent_id === null ? parent.id : parent.parent_id;
      parentAuthorId = parent.user_id;
    }

    const comment = await trx
      .insertInto("comments")
      .values({
        post_id: input.postId,
        user_id: input.userId,
        parent_id: parentId,
        content: input.content,
        images: input.images,
      })
      .returning([
        "id",
        "post_id",
        "parent_id",
        "content",
        "images",
        "created_at",
      ])
      .executeTakeFirstOrThrow();

    await insertNotifications(
      trx,
      commentNotifications({
        actorId: input.userId,
        postAuthorId: post.user_id,
        parentAuthorId,
        postId: input.postId,
        commentId: comment.id,
      }),
    );

    const author = await trx
      .selectFrom("users")
      .leftJoin(
        "teams as favorite_teams",
        "favorite_teams.id",
        "users.favorite_team_id",
      )
      .select(authorColumns)
      .where("users.id", "=", input.userId)
      .executeTakeFirstOrThrow();

    return {
      ...comment,
      author: toAuthor(author),
      reply_count: 0,
      reactions: emptyReactionSummary(),
    } satisfies Comment;
  });
}

export async function listTopLevelComments(
  postId: number,
  { viewerId, limit, cursor }: CommentPageOptions,
): Promise<CommentPage> {
  let query = selectComments()
    .where("comments.post_id", "=", postId)
    .where("comments.parent_id", "is", null);

  if (cursor) {
    query = query.where((eb) =>
      eb.or([
        eb("comments.created_at", "<", cursor.createdAt),
        eb.and([
          eb("comments.created_at", "=", cursor.createdAt),
          eb("comments.id", "<", cursor.id),
        ]),
      ]),
    );
  }

  const rows = await query
    .orderBy("comments.created_at", "desc")
    .orderBy("comments.id", "desc")
    .limit(limit + 1)
    .execute();

  return {
    comments: await hydrateComments(rows.slice(0, limit), viewerId),
    hasMore: rows.length > limit,
  };
}

export async function listReplies(
  parentId: number,
  { viewerId, limit, cursor }: CommentPageOptions,
): Promise<CommentPage> {
  let query = selectComments().where("comments.parent_id", "=", parentId);

  if (cursor) {
    query = query.where((eb) =>
      eb.or([
        eb("comments.created_at", ">", cursor.createdAt),
        eb.and([
          eb("comments.created_at", "=", cursor.createdAt),
          eb("comments.id", ">", cursor.id),
        ]),
      ]),
    );
  }

  const rows = await query
    .orderBy("comments.created_at", "asc")
    .orderBy("comments.id", "asc")
    .limit(limit + 1)
    .execute();

  return {
    comments: await hydrateComments(rows.slice(0, limit), viewerId),
    hasMore: rows.length > limit,
  };
}

export async function findDeletableComment(commentId: number, userId: number) {
  const comment = await db
    .selectFrom("comments")
    .innerJoin("posts", "posts.id", "comments.post_id")
    .select([
      "comments.post_id as post_id",
      "comments.user_id as author_id",
      "posts.user_id as post_author_id",
    ])
    .where("comments.id", "=", commentId)
    .executeTakeFirst();

  if (!comment) return "not-found" as const;
  if (comment.author_id !== userId && comment.post_author_id !== userId) {
    return "forbidden" as const;
  }

  const doomed = await db
    .selectFrom("comments")
    .select("images")
    .where((eb) =>
      eb.or([
        eb("id", "=", commentId),
        eb("parent_id", "=", commentId),
        eb(
          "parent_id",
          "in",
          eb
            .selectFrom("comments")
            .select("id")
            .where("parent_id", "=", commentId),
        ),
      ]),
    )
    .orderBy("id")
    .execute();

  return {
    postId: comment.post_id,
    removed: doomed.length,
    images: doomed.flatMap((row) => row.images),
  };
}

export async function deleteCommentById(commentId: number) {
  await db.deleteFrom("comments").where("id", "=", commentId).execute();
}

export async function countCommentsByPostIds(postIds: number[]) {
  const counts = new Map<number, number>();
  if (postIds.length === 0) return counts;

  const rows = await db
    .selectFrom("comments")
    .select(["post_id", (eb) => eb.fn.countAll<string>().as("count")])
    .where("post_id", "in", postIds)
    .groupBy("post_id")
    .execute();

  for (const row of rows) counts.set(row.post_id, Number(row.count));
  return counts;
}

async function hydrateComments(
  rows: Awaited<ReturnType<ReturnType<typeof selectComments>["execute"]>>,
  viewerId: number,
): Promise<Comment[]> {
  const commentIds = rows.map((row) => row.id);
  const [replyCounts, reactions] = await Promise.all([
    countRepliesByParentIds(commentIds),
    summarizeCommentReactions(commentIds, viewerId),
  ]);

  return rows.map((row) => ({
    id: row.id,
    post_id: row.post_id,
    parent_id: row.parent_id,
    content: row.content,
    created_at: row.created_at,
    author: toAuthor(row),
    images: row.images,
    reply_count: replyCounts.get(row.id) ?? 0,
    reactions: reactions.get(row.id) ?? emptyReactionSummary(),
  }));
}

async function countRepliesByParentIds(parentIds: number[]) {
  const counts = new Map<number, number>();
  if (parentIds.length === 0) return counts;

  const rows = await db
    .selectFrom("comments")
    .select(["parent_id", (eb) => eb.fn.countAll<string>().as("count")])
    .where("parent_id", "in", parentIds)
    .groupBy("parent_id")
    .execute();

  for (const row of rows) {
    if (row.parent_id !== null) counts.set(row.parent_id, Number(row.count));
  }
  return counts;
}
