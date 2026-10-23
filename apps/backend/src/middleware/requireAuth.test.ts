import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import Koa from "koa";
import jwt from "jsonwebtoken";
import { beforeEach, expect, it, jest } from "@jest/globals";

const verifyAccessToken = jest.fn<(token: string) => number>();
const signAccessToken = jest.fn<(userId: number) => string>();
const hashToken = jest.fn<(token: string) => string>();
const findValidRefreshToken =
  jest.fn<(hash: string) => Promise<{ user_id: number } | undefined>>();
jest.unstable_mockModule("../repositories/refreshTokens.js", () => ({
  findValidRefreshToken,
}));
jest.unstable_mockModule("../utils/jwt.js", () => ({
  verifyAccessToken,
  signAccessToken,
  hashToken,
  ACCESS_TOKEN_EXPIRES_IN_SECONDS: 900,
  REFRESH_TOKEN_EXPIRES_IN_MS: 604800000,
}));
const { requireAuth } = await import("./requireAuth.js");

function context(token?: string, refreshToken?: string) {
  const request = new IncomingMessage(new Socket());
  const ctx = new Koa().createContext(request, new ServerResponse(request));
  jest
    .spyOn(ctx.cookies, "get")
    .mockImplementation((name) =>
      name === "accessToken" ? token : refreshToken,
    );
  jest.spyOn(ctx.cookies, "set");
  return ctx;
}

beforeEach(() => {
  verifyAccessToken.mockReset();
  signAccessToken.mockReset().mockReturnValue("renewed-access");
  hashToken.mockReset().mockReturnValue("refresh-hash");
  findValidRefreshToken.mockReset();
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

it.each([undefined, "expired"])(
  "renews access with a valid refresh token when access is %s",
  async (token) => {
    const ctx = context(token, "refresh");
    const next = jest.fn<() => Promise<void>>();
    verifyAccessToken.mockImplementation(() => {
      throw new jwt.TokenExpiredError("Expired", new Date());
    });
    findValidRefreshToken.mockResolvedValue({ user_id: 7 });
    await requireAuth(ctx, next);
    expect(hashToken).toHaveBeenCalledWith("refresh");
    expect(findValidRefreshToken).toHaveBeenCalledWith("refresh-hash");
    expect(signAccessToken).toHaveBeenCalledWith(7);
    expect(ctx.state.userId).toBe(7);
    expect(ctx.cookies.set).toHaveBeenCalledWith(
      "accessToken",
      "renewed-access",
      expect.objectContaining({ maxAge: 900000, httpOnly: true }),
    );
    expect(ctx.cookies.set).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledTimes(1);
  },
);

it("does not query refresh tokens while access is valid", async () => {
  const ctx = context("access", "refresh");
  verifyAccessToken.mockReturnValue(1);
  await requireAuth(ctx, async () => {});
  expect(findValidRefreshToken).not.toHaveBeenCalled();
  expect(ctx.cookies.set).not.toHaveBeenCalled();
});

it("clears cookies and rejects an unusable refresh token", async () => {
  const ctx = context(undefined, "invalid-refresh");
  const next = jest.fn<() => Promise<void>>();
  findValidRefreshToken.mockResolvedValue(undefined);
  await requireAuth(ctx, next);
  expect(ctx.status).toBe(401);
  expect(ctx.cookies.set).toHaveBeenCalledWith(
    "accessToken",
    null,
    expect.any(Object),
  );
  expect(ctx.cookies.set).toHaveBeenCalledWith(
    "refreshToken",
    null,
    expect.any(Object),
  );
  expect(next).not.toHaveBeenCalled();
});

it("propagates refresh database errors without authenticating", async () => {
  const ctx = context(undefined, "refresh");
  const next = jest.fn<() => Promise<void>>();
  const error = new Error("Database unavailable");
  findValidRefreshToken.mockRejectedValue(error);
  await expect(requireAuth(ctx, next)).rejects.toBe(error);
  expect(next).not.toHaveBeenCalled();
  expect(ctx.cookies.set).not.toHaveBeenCalled();
});
