import Router from "@koa/router";
import { requireAuth } from "../middleware/requireAuth.js";
import { findProfileById } from "../repositories/users.js";
import { userIdParamsSchema } from "../schemas/userSchemas.js";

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

  const favoriteTeam =
    profile.team_id === null || profile.team_name === null
      ? null
      : {
          id: profile.team_id,
          name: profile.team_name,
          shortName: profile.team_short_name,
          tla: profile.team_tla,
          crestUrl: profile.team_crest_url,
        };

  ctx.body = {
    user: {
      id: profile.id,
      username: profile.username,
      firstName: profile.first_name,
      lastName: profile.last_name,
      bio: profile.bio,
      profilePictureUrl: profile.profile_picture_url,
      favoriteTeam,
    },
  };
});
