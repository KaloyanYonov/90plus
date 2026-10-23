import Router from "@koa/router";
import { z } from "zod";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  followUser,
  listFollows,
  summarizeFollows,
  unfollowUser,
} from "../repositories/follows.js";
import { findUserById } from "../repositories/users.js";
import { userIdParamsSchema } from "../schemas/userSchemas.js";
import { limitSchema } from "../schemas/cursor.js";
import { toAuthorResponse } from "./serializers.js";

export const followsRouter = new Router();
const listQuerySchema = userIdParamsSchema.extend({
  cursor: z
    .string()
    .regex(/^[1-9]\d*$/, "Cursor is not valid")
    .transform(Number)
    .refine(Number.isSafeInteger, "Cursor is not valid")
    .optional(),
  limit: limitSchema(50, 20),
});

for (const direction of ["followers", "following"] as const) {
  followsRouter.get(`/users/:id/${direction}`, requireAuth, async (ctx) => {
    const parsed = listQuerySchema.safeParse({ ...ctx.query, ...ctx.params });
    if (!parsed.success) {
      ctx.status = 400;
      ctx.body = {
        error: parsed.error.issues[0]?.message ?? "Invalid input",
      };
      return;
    }
    if (!(await findUserById(parsed.data.id))) {
      ctx.status = 404;
      ctx.body = { error: "User not found" };
      return;
    }
    const page = await listFollows(parsed.data.id, direction, parsed.data);
    const last = page.users.at(-1);
    ctx.body = {
      users: page.users.map(toAuthorResponse),
      nextCursor: page.hasMore && last ? String(last.id) : null,
    };
  });
}

for (const method of ["put", "delete"] as const) {
  followsRouter[method]("/users/:id/follow", requireAuth, async (ctx) => {
    const parsed = userIdParamsSchema.safeParse(ctx.params);
    if (!parsed.success) {
      ctx.status = 400;
      ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
      return;
    }
    const userId = parsed.data.id;
    if (userId === ctx.state.userId) {
      ctx.status = 400;
      ctx.body = { error: "You cannot follow yourself" };
      return;
    }
    if (!(await findUserById(userId))) {
      ctx.status = 404;
      ctx.body = { error: "User not found" };
      return;
    }

    const changeFollow = method === "put" ? followUser : unfollowUser;
    await changeFollow(ctx.state.userId, userId);
    ctx.body = await summarizeFollows(userId, ctx.state.userId);
  });
}
