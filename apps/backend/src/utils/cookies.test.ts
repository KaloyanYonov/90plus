import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import Koa from "koa";
import { afterEach, expect, it, jest } from "@jest/globals";
import { clearAuthCookies, setAuthCookies } from "./cookies.js";

const originalNodeEnv = process.env.NODE_ENV;
const originalCookieSecure = process.env.COOKIE_SECURE;

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
  if (originalCookieSecure === undefined) delete process.env.COOKIE_SECURE;
  else process.env.COOKIE_SECURE = originalCookieSecure;
});

function context(https = false) {
  const app = new Koa();
  app.proxy = true;
  const request = new IncomingMessage(new Socket());
  request.headers["x-forwarded-proto"] = https ? "https" : "http";
  return app.createContext(request, new ServerResponse(request));
}

it("sets and clears both cookies over local Docker HTTP in production", () => {
  process.env.NODE_ENV = "production";
  process.env.COOKIE_SECURE = "false";
  const ctx = context();
  setAuthCookies(ctx, "access", "refresh");
  const cookies = ctx.res.getHeader("Set-Cookie");
  expect(cookies).toEqual([
    expect.stringMatching(/^accessToken=access;/),
    expect.stringMatching(/^refreshToken=refresh;/),
  ]);
  if (!Array.isArray(cookies))
    throw new Error("Missing authentication cookies");
  for (const cookie of cookies) {
    expect(cookie).not.toMatch(/; secure/i);
    expect(cookie).toMatch(/httponly/i);
    expect(cookie).toMatch(/samesite=strict/i);
  }
  const logout = context();
  clearAuthCookies(logout);
  expect(logout.res.getHeader("Set-Cookie")).toEqual([
    expect.stringMatching(/^accessToken=;.*expires=Thu, 01 Jan 1970/i),
    expect.stringMatching(/^refreshToken=;.*expires=Thu, 01 Jan 1970/i),
  ]);
});

it("defaults to secure cookies in production", () => {
  process.env.NODE_ENV = "production";
  delete process.env.COOKIE_SECURE;
  const ctx = context(true);
  setAuthCookies(ctx, "access", "refresh");
  expect(ctx.res.getHeader("Set-Cookie")).toEqual([
    expect.stringMatching(/^accessToken=access;.*; secure/i),
    expect.stringMatching(/^refreshToken=refresh;.*; secure/i),
  ]);
  expect(() => setAuthCookies(context(), "access", "refresh")).toThrow(
    "Cannot send secure cookie over unencrypted connection",
  );
});

it("honors explicit secure cookies outside production", () => {
  process.env.NODE_ENV = "development";
  process.env.COOKIE_SECURE = "true";
  const ctx = context(true);
  setAuthCookies(ctx, "access", "refresh");
  expect(ctx.res.getHeader("Set-Cookie")).toEqual([
    expect.stringMatching(/; secure/i),
    expect.stringMatching(/; secure/i),
  ]);
});

it("rejects invalid cookie security configuration", () => {
  process.env.COOKIE_SECURE = "invalid";
  expect(() => setAuthCookies(context(), "access", "refresh")).toThrow(
    "COOKIE_SECURE must be true or false",
  );
});

it.each([
  ["true", true],
  ["false", false],
])(
  "trusts proxy headers only when cookies are secure (%s)",
  async (cookieSecure, proxy) => {
    process.env.COOKIE_SECURE = cookieSecure;
    jest.resetModules();
    const { app } = await import("../app.js");
    expect(app.proxy).toBe(proxy);
  },
);
