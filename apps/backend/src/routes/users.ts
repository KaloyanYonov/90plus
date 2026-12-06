import Router from "@koa/router";
import {
  PROFILE_IMAGES,
  isProfileImageUrl,
  profileImagePublicId,
} from "../constants/images.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  findProfileById,
  searchUsers,
  updateProfileById,
} from "../repositories/users.js";
import { findKalosBalance } from "../repositories/predictions.js";
import { encodeTextCursor } from "../schemas/cursor.js";
import {
  updateProfileSchema,
  userIdParamsSchema,
  userSearchQuerySchema,
} from "../schemas/userSchemas.js";
import { deleteImage } from "../services/cloudinary.js";
import { toAuthorResponse, toProfileResponse } from "./serializers.js";

export const usersRouter = new Router();

usersRouter.get("/users", requireAuth, async (ctx) => {
  const parsed = userSearchQuerySchema.safeParse(ctx.query);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const page = await searchUsers({
    query: parsed.data.q,
    limit: parsed.data.limit,
    cursor: parsed.data.cursor,
  });
  const last = page.users.at(-1);

  ctx.body = {
    users: page.users.map(toAuthorResponse),
    nextCursor:
      page.hasMore && last ? encodeTextCursor(last.sort_key, last.id) : null,
  };
});

usersRouter.get("/users/:id", requireAuth, async (ctx) => {
  const parsed = userIdParamsSchema.safeParse(ctx.params);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const isOwnProfile = parsed.data.id === ctx.state.userId;
  const [profile, kalos] = await Promise.all([
    findProfileById(parsed.data.id, ctx.state.userId),
    isOwnProfile ? findKalosBalance(parsed.data.id) : null,
  ]);
  if (!profile) {
    ctx.status = 404;
    ctx.body = { error: "User not found" };
    return;
  }

  ctx.body = { user: toProfileResponse(profile, kalos) };
});

usersRouter.patch("/me/profile", requireAuth, async (ctx) => {
  const parsed = updateProfileSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const images = {
    avatar: parsed.data.profilePictureUrl,
    cover: parsed.data.coverPictureUrl,
  };
  for (const image of PROFILE_IMAGES) {
    const url = images[image];
    if (url && !isProfileImageUrl(url, image, ctx.state.userId)) {
      ctx.status = 400;
      ctx.body = { error: "Image must be one you uploaded" };
      return;
    }
  }

  const result = await updateProfileById(ctx.state.userId, {
    first_name: parsed.data.firstName,
    last_name: parsed.data.lastName,
    bio: parsed.data.bio,
    profile_picture_url: images.avatar,
    cover_picture_url: images.cover,
    favorite_team_id: parsed.data.favoriteTeamId,
    onboarding_completed: parsed.data.onboardingCompleted,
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

  for (const image of PROFILE_IMAGES) {
    if (images[image] !== null) continue;
    try {
      await deleteImage(profileImagePublicId(image, ctx.state.userId));
    } catch (error) {
      ctx.app.emit("error", error, ctx);
    }
  }

  ctx.status = 204;
});
