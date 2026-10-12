import Router from "@koa/router";
import { requireAuth } from "../middleware/requireAuth.js";
import { findProfileById } from "../repositories/users.js";

export const usersRouter = new Router();
const USER_ID_PATTERN = /^[1-9]\d*$/;

usersRouter.get("/users/:id", requireAuth, async (ctx) => {
  const rawId = ctx.params.id ?? "";
  const id = Number(rawId);
  if (!USER_ID_PATTERN.test(rawId) || !Number.isSafeInteger(id)) {
    ctx.status = 400;
    ctx.body = { error: "User id must be a positive integer" };
    return;
  }

  const profile = await findProfileById(id);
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
