import Router from "@koa/router";
import type { Context } from "koa";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireGroupParticipation } from "../middleware/requireGroupParticipation.js";
import {
  createPost,
  deletePost,
  findEditablePost,
  findPostById,
  listGlobalFeed,
  listFollowingFeed,
  listLikedPosts,
  listPostImages,
  listTeamFeed,
  listUserPosts,
  updatePost,
  type FeedPage,
} from "../repositories/posts.js";
import { findFavoriteTeamId, findUserById } from "../repositories/users.js";
import { encodeCursor } from "../schemas/cursor.js";
import { discardImages, ownsImages } from "./images.js";
import { idParamSchema } from "../schemas/params.js";
import {
  createPostSchema,
  feedQuerySchema,
  updatePostSchema,
  userFeedQuerySchema,
} from "../schemas/postSchemas.js";
import { toPostResponse } from "./serializers.js";

export const postsRouter = new Router();

export function toFeedResponse(page: FeedPage) {
  const last = page.posts.at(-1);
  return {
    posts: page.posts.map(toPostResponse),
    nextCursor: page.hasMore && last ? encodeCursor(last) : null,
  };
}

function parseFeedQuery(ctx: Context) {
  const parsed = feedQuerySchema.safeParse(ctx.query);
  if (parsed.success) return parsed.data;

  ctx.status = 400;
  ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  return null;
}

postsRouter.post("/posts", requireAuth, async (ctx) => {
  const parsed = createPostSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  if (!ownsImages(ctx, parsed.data.images)) return;

  const post = await createPost({
    userId: ctx.state.userId,
    content: parsed.data.content,
    teamIds: parsed.data.teamIds,
    images: parsed.data.images,
  });
  if (post === "teams-not-found") {
    ctx.status = 400;
    ctx.body = { error: "One or more tagged teams were not found" };
    return;
  }

  ctx.status = 201;
  ctx.body = { post: toPostResponse(post) };
});

postsRouter.get("/posts/:postId", requireAuth, async (ctx) => {
  const postId = idParamSchema.safeParse(ctx.params.postId);
  const post = postId.success
    ? await findPostById(postId.data, ctx.state.userId)
    : undefined;
  if (!post || post.group_id !== null) {
    ctx.status = 404;
    ctx.body = { error: "Post not found" };
    return;
  }

  ctx.body = { post: toPostResponse(post) };
});

async function findOwnPost(ctx: Context, action: string) {
  const postId = idParamSchema.safeParse(ctx.params.postId);
  if (!postId.success) {
    ctx.status = 404;
    ctx.body = { error: "Post not found" };
    return null;
  }

  const post = await findEditablePost(postId.data, ctx.state.userId);
  if (post === "not-found") {
    ctx.status = 404;
    ctx.body = { error: "Post not found" };
    return null;
  }
  if (post === "forbidden") {
    ctx.status = 403;
    ctx.body = { error: `You cannot ${action} this post` };
    return null;
  }
  return { id: postId.data, ...post };
}

postsRouter.patch(
  "/posts/:postId",
  requireAuth,
  requireGroupParticipation,
  async (ctx) => {
    const post = await findOwnPost(ctx, "edit");
    if (!post) return;

    const parsed = updatePostSchema.safeParse(ctx.request.body);
    if (!parsed.success) {
      ctx.status = 400;
      ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
      return;
    }
    if (parsed.data.content.length === 0 && post.images.length === 0) {
      ctx.status = 400;
      ctx.body = { error: "Post content is required" };
      return;
    }

    const updated = await updatePost(post.id, ctx.state.userId, parsed.data);
    if (updated === "teams-not-found") {
      ctx.status = 400;
      ctx.body = { error: "One or more tagged teams were not found" };
      return;
    }

    ctx.body = { post: toPostResponse(updated) };
  },
);

postsRouter.delete("/posts/:postId", requireAuth, async (ctx) => {
  const post = await findOwnPost(ctx, "delete");
  if (!post) return;

  if (!(await discardImages(ctx, await listPostImages(post.id)))) return;
  await deletePost(post.id);

  ctx.body = { deleted: post.id };
});

postsRouter.get("/feed/global", requireAuth, async (ctx) => {
  const options = parseFeedQuery(ctx);
  if (!options) return;

  ctx.body = toFeedResponse(
    await listGlobalFeed({ ...options, viewerId: ctx.state.userId }),
  );
});

postsRouter.get("/feed/following", requireAuth, async (ctx) => {
  const options = parseFeedQuery(ctx);
  if (!options) return;

  ctx.body = toFeedResponse(
    await listFollowingFeed({ ...options, viewerId: ctx.state.userId }),
  );
});

// Falls back to the global feed while the user has not picked a favourite team.
postsRouter.get("/feed/team", requireAuth, async (ctx) => {
  const options = parseFeedQuery(ctx);
  if (!options) return;

  const feedOptions = { ...options, viewerId: ctx.state.userId };
  const user = await findFavoriteTeamId(ctx.state.userId);
  const page = user?.favorite_team_id
    ? await listTeamFeed(user.favorite_team_id, feedOptions)
    : await listGlobalFeed(feedOptions);

  ctx.body = toFeedResponse(page);
});

async function parseUserFeedQuery(ctx: Context) {
  const parsed = userFeedQuerySchema.safeParse({ ...ctx.query, ...ctx.params });
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return null;
  }
  if (!(await findUserById(parsed.data.id))) {
    ctx.status = 404;
    ctx.body = { error: "User not found" };
    return null;
  }

  const { id, ...options } = parsed.data;
  return { userId: id, options: { ...options, viewerId: ctx.state.userId } };
}

postsRouter.get("/users/:id/posts", requireAuth, async (ctx) => {
  const query = await parseUserFeedQuery(ctx);
  if (!query) return;

  ctx.body = toFeedResponse(await listUserPosts(query.userId, query.options));
});

postsRouter.get("/users/:id/likes", requireAuth, async (ctx) => {
  const query = await parseUserFeedQuery(ctx);
  if (!query) return;

  const page = await listLikedPosts(query.userId, query.options);
  const last = page.posts.at(-1);
  ctx.body = {
    posts: page.posts.map(toPostResponse),
    nextCursor:
      page.hasMore && last
        ? encodeCursor({ created_at: last.liked_at, id: last.id })
        : null,
  };
});
