import type { Context } from "koa";
import {
  ACCESS_TOKEN_EXPIRES_IN_SECONDS,
  REFRESH_TOKEN_EXPIRES_IN_MS,
} from "./jwt.js";

export const ACCESS_TOKEN_COOKIE = "accessToken";
export const REFRESH_TOKEN_COOKIE = "refreshToken";

export function cookiesAreSecure() {
  const secure = process.env.COOKIE_SECURE;
  if (secure !== undefined && secure !== "true" && secure !== "false") {
    throw new Error("COOKIE_SECURE must be true or false");
  }
  return secure === undefined
    ? process.env.NODE_ENV === "production"
    : secure === "true";
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "strict",
    secure: cookiesAreSecure(),
    path: "/",
  } as const;
}

export function setAccessTokenCookie(ctx: Context, accessToken: string) {
  ctx.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
    ...cookieOptions(),
    maxAge: ACCESS_TOKEN_EXPIRES_IN_SECONDS * 1000,
  });
}

export function setAuthCookies(
  ctx: Context,
  accessToken: string,
  refreshToken: string,
) {
  setAccessTokenCookie(ctx, accessToken);
  ctx.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...cookieOptions(),
    maxAge: REFRESH_TOKEN_EXPIRES_IN_MS,
  });
}

export function clearAuthCookies(ctx: Context) {
  ctx.cookies.set(ACCESS_TOKEN_COOKIE, null, cookieOptions());
  ctx.cookies.set(REFRESH_TOKEN_COOKIE, null, cookieOptions());
}
