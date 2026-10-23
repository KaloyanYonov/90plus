import type { Middleware } from "koa";
import jwt from "jsonwebtoken";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  clearAuthCookies,
  setAccessTokenCookie,
} from "../utils/cookies.js";
import { hashToken, signAccessToken, verifyAccessToken } from "../utils/jwt.js";
import { findValidRefreshToken } from "../repositories/refreshTokens.js";

export const requireAuth: Middleware = async (ctx, next) => {
  const token = ctx.cookies.get(ACCESS_TOKEN_COOKIE);
  if (token) {
    try {
      ctx.state.userId = verifyAccessToken(token);
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    }
  }
  if (!ctx.state.userId) {
    const refreshToken = ctx.cookies.get(REFRESH_TOKEN_COOKIE);
    const stored = refreshToken
      ? await findValidRefreshToken(hashToken(refreshToken))
      : undefined;
    if (!stored) {
      if (refreshToken) clearAuthCookies(ctx);
      ctx.status = 401;
      ctx.body = {
        error: token
          ? "Invalid or expired access token"
          : "Missing access token",
      };
      return;
    }
    ctx.state.userId = stored.user_id;
    setAccessTokenCookie(ctx, signAccessToken(stored.user_id));
  }
  await next();
};
