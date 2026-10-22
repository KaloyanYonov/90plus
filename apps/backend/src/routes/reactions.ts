import Router from "@koa/router";
import type { Context } from "koa";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireGroupParticipation } from "../middleware/requireGroupParticipation.js";
import {
  clearCommentReaction,
  clearPostReaction,
  listCommentReactors,
  listPostReactors,
  setCommentReaction,
  setPostReaction,
  type ReactorPage,
} from "../repositories/reactions.js";
import { encodeCursor } from "../schemas/cursor.js";
import { idParamSchema } from "../schemas/params.js";
import {
  reactionSchema,
  reactorsQuerySchema,
} from "../schemas/reactionSchemas.js";
import { toAuthorResponse, toReactionsResponse } from "./serializers.js";

export const reactionsRouter = new Router();

function toReactorPageResponse(page: ReactorPage) {
  const last = page.reactors.at(-1);
  return {
    users: page.reactors.map(toAuthorResponse),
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

function parseType(ctx: Context) {
  const parsed = reactionSchema.safeParse(ctx.request.body);
  if (parsed.success) return parsed.data.type;

  ctx.status = 400;
  ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  return null;
}

function parseReactorsQuery(ctx: Context) {
  const parsed = reactorsQuerySchema.safeParse(ctx.query);
  if (parsed.success) return parsed.data;

  ctx.status = 400;
  ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  return null;
}

reactionsRouter.get("/posts/:postId/reactions", requireAuth, async (ctx) => {
  const postId = parseId(ctx, "postId", "Post not found");
  if (postId === null) return;

  const query = parseReactorsQuery(ctx);
  if (!query) return;

  const page = await listPostReactors(postId, query.type, query);
  if (page === "post-not-found") {
    ctx.status = 404;
    ctx.body = { error: "Post not found" };
    return;
  }

  ctx.body = toReactorPageResponse(page);
});

reactionsRouter.get(
  "/comments/:commentId/reactions",
  requireAuth,
  async (ctx) => {
    const commentId = parseId(ctx, "commentId", "Comment not found");
    if (commentId === null) return;

    const query = parseReactorsQuery(ctx);
    if (!query) return;

    const page = await listCommentReactors(commentId, query.type, query);
    if (page === "comment-not-found") {
      ctx.status = 404;
      ctx.body = { error: "Comment not found" };
      return;
    }

    ctx.body = toReactorPageResponse(page);
  },
);

reactionsRouter.put(
  "/posts/:postId/reactions",
  requireAuth,
  requireGroupParticipation,
  async (ctx) => {
    const postId = parseId(ctx, "postId", "Post not found");
    if (postId === null) return;

    const type = parseType(ctx);
    if (type === null) return;

    const reactions = await setPostReaction(postId, ctx.state.userId, type);
    if (reactions === "post-not-found") {
      ctx.status = 404;
      ctx.body = { error: "Post not found" };
      return;
    }

    ctx.body = { reactions: toReactionsResponse(reactions) };
  },
);

reactionsRouter.delete(
  "/posts/:postId/reactions",
  requireAuth,
  requireGroupParticipation,
  async (ctx) => {
    const postId = parseId(ctx, "postId", "Post not found");
    if (postId === null) return;

    const reactions = await clearPostReaction(postId, ctx.state.userId);
    ctx.body = { reactions: toReactionsResponse(reactions) };
  },
);

reactionsRouter.put(
  "/comments/:commentId/reactions",
  requireAuth,
  requireGroupParticipation,
  async (ctx) => {
    const commentId = parseId(ctx, "commentId", "Comment not found");
    if (commentId === null) return;

    const type = parseType(ctx);
    if (type === null) return;

    const reactions = await setCommentReaction(
      commentId,
      ctx.state.userId,
      type,
    );
    if (reactions === "comment-not-found") {
      ctx.status = 404;
      ctx.body = { error: "Comment not found" };
      return;
    }

    ctx.body = { reactions: toReactionsResponse(reactions) };
  },
);

reactionsRouter.delete(
  "/comments/:commentId/reactions",
  requireAuth,
  requireGroupParticipation,
  async (ctx) => {
    const commentId = parseId(ctx, "commentId", "Comment not found");
    if (commentId === null) return;

    const reactions = await clearCommentReaction(commentId, ctx.state.userId);
    ctx.body = { reactions: toReactionsResponse(reactions) };
  },
);
