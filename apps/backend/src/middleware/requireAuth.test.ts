import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import Koa from "koa";
import jwt from "jsonwebtoken";
import { beforeEach, expect, it, jest } from "@jest/globals";

const verifyAccessToken = jest.fn<(token: string) => number>();
jest.unstable_mockModule("../utils/jwt.js", () => ({
  verifyAccessToken,
  ACCESS_TOKEN_EXPIRES_IN_SECONDS: 900,
  REFRESH_TOKEN_EXPIRES_IN_MS: 604800000,
}));
const { requireAuth } = await import("./requireAuth.js");

function context(token?: string) {
  const request = new IncomingMessage(new Socket());
  const ctx = new Koa().createContext(request, new ServerResponse(request));
  jest.spyOn(ctx.cookies, "get").mockReturnValue(token);
  return ctx;
}

beforeEach(() => {
  verifyAccessToken.mockReset();
});

it("rejects a missing cookie without calling next", async () => {
  const ctx = context();
  const next = jest.fn<() => Promise<void>>();
  await requireAuth(ctx, next);
  expect(ctx.status).toBe(401);
  expect(ctx.body).toEqual({ error: "Missing access token" });
  expect(verifyAccessToken).not.toHaveBeenCalled();
  expect(next).not.toHaveBeenCalled();
});

it("attaches the user ID and continues for a valid cookie", async () => {
  const ctx = context("token");
  const next = jest.fn<() => Promise<void>>();
  verifyAccessToken.mockReturnValue(1);
  await requireAuth(ctx, next);
  expect(ctx.cookies.get).toHaveBeenCalledWith("accessToken");
  expect(verifyAccessToken).toHaveBeenCalledWith("token");
  expect(ctx.state.userId).toBe(1);
  expect(next).toHaveBeenCalledTimes(1);
});

it.each([
  new jwt.JsonWebTokenError("Invalid token"),
  new jwt.TokenExpiredError("Expired token", new Date()),
])("rejects an invalid or expired cookie", async (error) => {
  const ctx = context("token");
  const next = jest.fn<() => Promise<void>>();
  verifyAccessToken.mockImplementation(() => {
    throw error;
  });
  await requireAuth(ctx, next);
  expect(ctx.status).toBe(401);
  expect(ctx.body).toEqual({ error: "Invalid or expired access token" });
  expect(next).not.toHaveBeenCalled();
});

it("propagates unexpected errors rather than returning unauthorized", async () => {
  const error = new Error("Missing configuration");
  verifyAccessToken.mockImplementation(() => {
    throw error;
  });
  await expect(requireAuth(context("token"), async () => {})).rejects.toBe(
    error,
  );
});
