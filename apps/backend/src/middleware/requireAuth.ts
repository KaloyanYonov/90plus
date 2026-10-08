import type { Middleware } from "koa";
import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_COOKIE } from "../utils/cookies.js";
import { verifyAccessToken } from "../utils/jwt.js";

export const requireAuth: Middleware = async (ctx, next) => {
  const token = ctx.cookies.get(ACCESS_TOKEN_COOKIE);
  if (!token) {
    ctx.status = 401;
    ctx.body = { error: "Missing access token" };
    return;
  }
  try {
    ctx.state.userId = verifyAccessToken(token);
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    ctx.status = 401;
    ctx.body = { error: "Invalid or expired access token" };
    return;
  }
  await next();
};
