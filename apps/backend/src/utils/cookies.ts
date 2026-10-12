import type { Context } from "koa";
import {
  ACCESS_TOKEN_EXPIRES_IN_SECONDS,
  REFRESH_TOKEN_EXPIRES_IN_MS,
} from "./jwt.js";

export const ACCESS_TOKEN_COOKIE = "accessToken";
export const REFRESH_TOKEN_COOKIE = "refreshToken";

const cookieOptions = {
  httpOnly: true,
  sameSite: "strict",
  secure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === "true"
      : process.env.NODE_ENV === "production",
  path: "/",
} as const;

export function setAuthCookies(
  ctx: Context,
  accessToken: string,
  refreshToken: string,
) {
  ctx.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
    ...cookieOptions,
    maxAge: ACCESS_TOKEN_EXPIRES_IN_SECONDS * 1000,
  });
  ctx.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...cookieOptions,
    maxAge: REFRESH_TOKEN_EXPIRES_IN_MS,
  });
}

export function clearAuthCookies(ctx: Context) {
  ctx.cookies.set(ACCESS_TOKEN_COOKIE, null, cookieOptions);
  ctx.cookies.set(REFRESH_TOKEN_COOKIE, null, cookieOptions);
}
