import Router from "@koa/router";
import bcrypt from "bcryptjs";
import {
  loginSchema,
  onboardingSchema,
  registerSchema,
} from "../schemas/authSchemas.js";
import {
  revokeRefreshToken,
  saveRefreshToken,
} from "../repositories/refreshTokens.js";
import {
  clearAuthCookies,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from "../utils/cookies.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  signAccessToken,
  generateRefreshToken,
  hashToken,
  REFRESH_TOKEN_EXPIRES_IN_MS,
} from "../utils/jwt.js";
import {
  createUser,
  findUserByEmail,
  findUserByUsername,
  findUserById,
  findTeamById,
  updateUserOnboarding,
} from "../repositories/users.js";

export const authRouter = new Router();

authRouter.get("/me", requireAuth, async (ctx) => {
  const user = await findUserById(ctx.state.userId);
  if (!user) {
    ctx.status = 401;
    ctx.body = { error: "User no longer exists" };
    return;
  }
  ctx.body = { user };
});

authRouter.patch("/me/onboarding", requireAuth, async (ctx) => {
  const parsed = onboardingSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const { firstName, lastName, favoriteTeamId, profilePictureUrl } = parsed.data;
  if (!(await findTeamById(favoriteTeamId))) {
    ctx.status = 400;
    ctx.body = { error: "Choose a valid favourite team" };
    return;
  }

  const user = await updateUserOnboarding(ctx.state.userId, {
    firstName,
    lastName,
    favoriteTeamId,
    profilePictureUrl: profilePictureUrl || null,
  });
  if (!user) {
    ctx.status = 409;
    ctx.body = { error: "Onboarding has already been completed" };
    return;
  }
  ctx.body = { user };
});

authRouter.post("/register", async (ctx) => {
  const parsed = registerSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const { email, username, password } = parsed.data;

  if (await findUserByEmail(email)) {
    ctx.status = 409;
    ctx.body = { error: "Email already in use" };
    return;
  }

  if (await findUserByUsername(username)) {
    ctx.status = 409;
    ctx.body = { error: "Username already taken" };
    return;
  }

  const user = await createUser({
    email,
    username,
    passwordHash: await bcrypt.hash(password, 10),
  });

  ctx.status = 201;
  ctx.body = { user };
});

authRouter.post("/login", async (ctx) => {
  const parsed = loginSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }
  const { email, password } = parsed.data;
  const user = await findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    ctx.status = 401;
    ctx.body = { error: "Invalid email or password" };
    return;
  }
  const accessToken = signAccessToken(user.id);
  const refreshToken = generateRefreshToken();
  await saveRefreshToken(
    user.id,
    hashToken(refreshToken),
    new Date(Date.now() + REFRESH_TOKEN_EXPIRES_IN_MS),
  );
  setAuthCookies(ctx, accessToken, refreshToken);
  ctx.body = {
    user: { id: user.id, email: user.email, username: user.username },
  };
});


authRouter.post("/logout", async (ctx) => {
  const token = ctx.cookies.get(REFRESH_TOKEN_COOKIE);
  if (token) await revokeRefreshToken(hashToken(token));
  clearAuthCookies(ctx);
  ctx.status = 204;
});
