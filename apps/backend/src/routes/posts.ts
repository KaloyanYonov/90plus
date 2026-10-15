import Router from "@koa/router";
import type { Context } from "koa";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  createPost,
  listGlobalFeed,
  listTeamFeed,
  type FeedPage,
  type Post,
  type PostAuthor,
} from "../repositories/posts.js";
import { findFavoriteTeamId } from "../repositories/users.js";
import {
  createPostSchema,
  encodeFeedCursor,
  feedQuerySchema,
} from "../schemas/postSchemas.js";

export const postsRouter = new Router();

function toAuthorResponse(author: PostAuthor) {
  const team = author.favorite_team;
  return {
    id: author.id,
    username: author.username,
    firstName: author.first_name,
    lastName: author.last_name,
    profilePictureUrl: author.profile_picture_url,
    favoriteTeam: team && {
      name: team.name,
      shortName: team.short_name,
      tla: team.tla,
      crestUrl: team.crest_url,
    },
  };
}

function toPostResponse(post: Post) {
  return {
    id: post.id,
    content: post.content,
    createdAt: post.created_at.toISOString(),
    author: toAuthorResponse(post.author),
    teams: post.teams.map((team) => ({
      id: team.id,
      name: team.name,
      shortName: team.short_name,
      tla: team.tla,
      crestUrl: team.crest_url,
    })),
  };
}

function toFeedResponse(page: FeedPage) {
  const last = page.posts.at(-1);
  return {
    posts: page.posts.map(toPostResponse),
    nextCursor: page.hasMore && last ? encodeFeedCursor(last) : null,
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

  const post = await createPost({
    userId: ctx.state.userId,
    content: parsed.data.content,
    teamIds: parsed.data.teamIds,
  });
  if (post === "teams-not-found") {
    ctx.status = 400;
    ctx.body = { error: "One or more tagged teams were not found" };
    return;
  }

  ctx.status = 201;
  ctx.body = { post: toPostResponse(post) };
});

postsRouter.get("/feed/global", requireAuth, async (ctx) => {
  const options = parseFeedQuery(ctx);
  if (!options) return;

  ctx.body = toFeedResponse(await listGlobalFeed(options));
});

// Falls back to the global feed while the user has not picked a favourite team.
postsRouter.get("/feed/team", requireAuth, async (ctx) => {
  const options = parseFeedQuery(ctx);
  if (!options) return;

  const user = await findFavoriteTeamId(ctx.state.userId);
  const page = user?.favorite_team_id
    ? await listTeamFeed(user.favorite_team_id, options)
    : await listGlobalFeed(options);

  ctx.body = toFeedResponse(page);
});
