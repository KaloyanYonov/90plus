import Router from "@koa/router";
import type { Context } from "koa";
import type { ZodType } from "zod";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireGroupParticipation } from "../middleware/requireGroupParticipation.js";
import {
  createComment,
  deleteCommentById,
  findDeletableComment,
  listReplies,
  listTopLevelComments,
  type CommentPage,
} from "../repositories/comments.js";
import {
  commentsQuerySchema,
  createCommentSchema,
  repliesQuerySchema,
} from "../schemas/commentSchemas.js";
import { encodeCursor } from "../schemas/cursor.js";
import { idParamSchema } from "../schemas/params.js";
import { discardImages, ownsImages } from "./images.js";
import { toCommentResponse } from "./serializers.js";

export const commentsRouter = new Router();

interface PageQuery {
  limit: number;
  cursor?: { createdAt: Date; id: number } | undefined;
}

function toCommentPageResponse(page: CommentPage) {
  const last = page.comments.at(-1);
  return {
    comments: page.comments.map(toCommentResponse),
    nextCursor: page.hasMore && last ? encodeCursor(last) : null,
  };
}

function parseId(ctx: Context, param: string, missing: string) {
  const parsed = idParamSchema.safeParse(ctx.params[param]);
  if (parsed.success) return parsed.data;

  ctx.status = 404;
  ctx.body = { error: missing };
  return null;
}

function parsePageQuery(ctx: Context, schema: ZodType<PageQuery, unknown>) {
  const parsed = schema.safeParse(ctx.query);
  if (parsed.success) return parsed.data;

  ctx.status = 400;
  ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  return null;
}

commentsRouter.get("/posts/:postId/comments", requireAuth, async (ctx) => {
  const postId = parseId(ctx, "postId", "Post not found");
  if (postId === null) return;

  const options = parsePageQuery(ctx, commentsQuerySchema);
  if (!options) return;

  ctx.body = toCommentPageResponse(
    await listTopLevelComments(postId, {
      ...options,
      viewerId: ctx.state.userId,
    }),
  );
});

commentsRouter.get("/comments/:commentId/replies", requireAuth, async (ctx) => {
  const commentId = parseId(ctx, "commentId", "Comment not found");
  if (commentId === null) return;

  const options = parsePageQuery(ctx, repliesQuerySchema);
  if (!options) return;

  ctx.body = toCommentPageResponse(
    await listReplies(commentId, { ...options, viewerId: ctx.state.userId }),
  );
});

commentsRouter.post(
  "/posts/:postId/comments",
  requireAuth,
  requireGroupParticipation,
  async (ctx) => {
    const postId = parseId(ctx, "postId", "Post not found");
    if (postId === null) return;

    const parsed = createCommentSchema.safeParse(ctx.request.body);
    if (!parsed.success) {
      ctx.status = 400;
      ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
      return;
    }

    if (!ownsImages(ctx, parsed.data.images)) return;

    const comment = await createComment({
      postId,
      userId: ctx.state.userId,
      parentId: parsed.data.parentId,
      content: parsed.data.content,
      images: parsed.data.images,
    });

    if (comment === "post-not-found") {
      ctx.status = 404;
      ctx.body = { error: "Post not found" };
      return;
    }
    if (comment === "parent-not-found") {
      ctx.status = 400;
      ctx.body = { error: "The comment you replied to no longer exists" };
      return;
    }

    ctx.status = 201;
    ctx.body = { comment: toCommentResponse(comment) };
  },
);

commentsRouter.delete("/comments/:commentId", requireAuth, async (ctx) => {
  const commentId = parseId(ctx, "commentId", "Comment not found");
  if (commentId === null) return;

  const result = await findDeletableComment(commentId, ctx.state.userId);
  if (result === "not-found") {
    ctx.status = 404;
    ctx.body = { error: "Comment not found" };
    return;
  }
  if (result === "forbidden") {
    ctx.status = 403;
    ctx.body = { error: "You cannot delete this comment" };
    return;
  }

  if (!(await discardImages(ctx, result.images))) return;
  await deleteCommentById(commentId);

  ctx.body = { removed: result.removed };
});
