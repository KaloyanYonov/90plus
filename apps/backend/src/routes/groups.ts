import Router from "@koa/router";
import type { Middleware } from "koa";
import { z } from "zod";
import { db } from "../db.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  addMember,
  createGroup,
  deleteGroup,
  findGroup,
  findMembership,
  listGroupImages,
  listGroups,
  listMembers,
  removeMember,
  updateGroup,
} from "../repositories/groups.js";
import {
  createPost,
  findPostById,
  listGroupFeed,
} from "../repositories/posts.js";
import { idParamSchema } from "../schemas/params.js";
import { createPostSchema, feedQuerySchema } from "../schemas/postSchemas.js";
import { discardImages, ownsImages } from "./images.js";
import { toFeedResponse } from "./posts.js";
import { toAuthorResponse, toPostResponse } from "./serializers.js";

export const groupsRouter = new Router();
const groupSchema = z
  .object({
    name: z.string().trim().min(1, "Group name is required").max(100),
    description: z.string().trim().max(1000).default(""),
  })
  .strict();

const requireGroup: Middleware = async (ctx, next) => {
  const id = idParamSchema.safeParse(ctx.params.groupId);
  const group = id.success
    ? await findGroup(id.data, ctx.state.userId)
    : undefined;
  if (!group) {
    ctx.status = 404;
    ctx.body = { error: "Group not found" };
    return;
  }
  ctx.state.group = group;
  await next();
};

async function membersBody(groupId: number) {
  return { members: (await listMembers(groupId)).map(toAuthorResponse) };
}

const requireCreator: Middleware = async (ctx, next) => {
  if (!ctx.state.group.isCreator) {
    ctx.status = 403;
    ctx.body = { error: "Only the group creator can manage this group" };
    return;
  }
  await next();
};

groupsRouter.get("/groups", requireAuth, async (ctx) => {
  ctx.body = { groups: await listGroups(ctx.state.userId) };
});

groupsRouter.post("/groups", requireAuth, async (ctx) => {
  const parsed = groupSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }
  ctx.status = 201;
  ctx.body = {
    group: await createGroup(
      ctx.state.userId,
      parsed.data.name,
      parsed.data.description,
    ),
  };
});

groupsRouter.get("/groups/:groupId", requireAuth, requireGroup, async (ctx) => {
  ctx.body = { group: ctx.state.group };
});

groupsRouter.put(
  "/groups/:groupId",
  requireAuth,
  requireGroup,
  requireCreator,
  async (ctx) => {
    const parsed = groupSchema.safeParse(ctx.request.body);
    if (!parsed.success) {
      ctx.status = 400;
      ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
      return;
    }
    ctx.body = {
      group: await updateGroup(
        ctx.state.group.id,
        ctx.state.userId,
        parsed.data.name,
        parsed.data.description,
      ),
    };
  },
);

groupsRouter.delete(
  "/groups/:groupId",
  requireAuth,
  requireGroup,
  requireCreator,
  async (ctx) => {
    if (!(await discardImages(ctx, await listGroupImages(ctx.state.group.id))))
      return;
    await deleteGroup(ctx.state.group.id);
    ctx.body = { deleted: ctx.state.group.id };
  },
);

groupsRouter.post(
  "/groups/:groupId/join",
  requireAuth,
  requireGroup,
  async (ctx) => {
    await addMember(ctx.state.group.id, ctx.state.userId);
    ctx.body = { group: await findGroup(ctx.state.group.id, ctx.state.userId) };
  },
);

groupsRouter.delete(
  "/groups/:groupId/membership",
  requireAuth,
  requireGroup,
  async (ctx) => {
    if (ctx.state.group.isCreator) {
      ctx.status = 403;
      ctx.body = { error: "The group creator cannot leave" };
      return;
    }
    await removeMember(ctx.state.group.id, ctx.state.userId);
    ctx.body = { group: await findGroup(ctx.state.group.id, ctx.state.userId) };
  },
);

groupsRouter.get(
  "/groups/:groupId/members",
  requireAuth,
  requireGroup,
  async (ctx) => {
    ctx.body = await membersBody(ctx.state.group.id);
  },
);

groupsRouter.post(
  "/groups/:groupId/members",
  requireAuth,
  requireGroup,
  requireCreator,
  async (ctx) => {
    const parsed = z
      .object({ userId: z.number().int().positive() })
      .strict()
      .safeParse(ctx.request.body);
    if (!parsed.success) {
      ctx.status = 400;
      ctx.body = { error: "A valid user id is required" };
      return;
    }
    const user = await db
      .selectFrom("users")
      .select("id")
      .where("id", "=", parsed.data.userId)
      .executeTakeFirst();
    if (!user) {
      ctx.status = 404;
      ctx.body = { error: "User not found" };
      return;
    }
    await addMember(ctx.state.group.id, user.id);
    ctx.body = await membersBody(ctx.state.group.id);
  },
);

groupsRouter.delete(
  "/groups/:groupId/members/:userId",
  requireAuth,
  requireGroup,
  requireCreator,
  async (ctx) => {
    const parsed = idParamSchema.safeParse(ctx.params.userId);
    const member = parsed.success
      ? await findMembership(ctx.state.group.id, parsed.data)
      : undefined;
    if (!member) {
      ctx.status = 404;
      ctx.body = { error: "Member not found" };
      return;
    }
    if (member.user_id === ctx.state.group.creatorId) {
      ctx.status = 403;
      ctx.body = { error: "The group creator cannot be removed" };
      return;
    }
    await removeMember(ctx.state.group.id, member.user_id);
    ctx.body = await membersBody(ctx.state.group.id);
  },
);

groupsRouter.get(
  "/groups/:groupId/posts",
  requireAuth,
  requireGroup,
  async (ctx) => {
    const parsed = feedQuerySchema.safeParse(ctx.query);
    if (!parsed.success) {
      ctx.status = 400;
      ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
      return;
    }
    ctx.body = toFeedResponse(
      await listGroupFeed(ctx.state.group.id, {
        ...parsed.data,
        viewerId: ctx.state.userId,
      }),
    );
  },
);

groupsRouter.post(
  "/groups/:groupId/posts",
  requireAuth,
  requireGroup,
  async (ctx) => {
    if (!ctx.state.group.isMember) {
      ctx.status = 403;
      ctx.body = { error: "Join this group to participate" };
      return;
    }
    const parsed = createPostSchema.safeParse(ctx.request.body);
    if (!parsed.success) {
      ctx.status = 400;
      ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
      return;
    }
    if (!ownsImages(ctx, parsed.data.images)) return;
    const post = await createPost({
      ...parsed.data,
      userId: ctx.state.userId,
      groupId: ctx.state.group.id,
    });
    if (post === "teams-not-found") {
      ctx.status = 400;
      ctx.body = { error: "One or more tagged teams were not found" };
      return;
    }
    ctx.status = 201;
    ctx.body = { post: toPostResponse(post) };
  },
);

groupsRouter.get(
  "/groups/:groupId/posts/:postId",
  requireAuth,
  requireGroup,
  async (ctx) => {
    const id = idParamSchema.safeParse(ctx.params.postId);
    const post = id.success
      ? await findPostById(id.data, ctx.state.userId)
      : undefined;
    if (!post || post.group_id !== ctx.state.group.id) {
      ctx.status = 404;
      ctx.body = { error: "Post not found" };
      return;
    }
    ctx.body = { post: toPostResponse(post) };
  },
);
