import Router from "@koa/router";
import { requireAuth } from "../middleware/requireAuth.js";
import { findProfileById, updateProfileById } from "../repositories/users.js";
import {
  updateProfileSchema,
  userIdParamsSchema,
} from "../schemas/userSchemas.js";
import { toProfileResponse } from "./serializers.js";

export const usersRouter = new Router();

usersRouter.get("/users/:id", requireAuth, async (ctx) => {
  const parsed = userIdParamsSchema.safeParse(ctx.params);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const profile = await findProfileById(parsed.data.id);
  if (!profile) {
    ctx.status = 404;
    ctx.body = { error: "User not found" };
    return;
  }

  ctx.body = { user: toProfileResponse(profile) };
});

usersRouter.patch("/me/profile", requireAuth, async (ctx) => {
  const parsed = updateProfileSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const result = await updateProfileById(ctx.state.userId, {
    first_name: parsed.data.firstName,
    last_name: parsed.data.lastName,
    bio: parsed.data.bio,
    profile_picture_url: parsed.data.profilePictureUrl,
    favorite_team_id: parsed.data.favoriteTeamId,
  });

  if (result === "team-not-found") {
    ctx.status = 400;
    ctx.body = { error: "Favorite team not found" };
    return;
  }
  if (result === "user-not-found") {
    ctx.status = 404;
    ctx.body = { error: "User not found" };
    return;
  }

  ctx.status = 204;
});
