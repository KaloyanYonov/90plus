import type { Server } from "node:http";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";
import {
  ACCESS_TOKEN_EXPIRES_IN_SECONDS,
  hashToken,
  verifyAccessToken,
} from "../utils/jwt.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Server;
let baseUrl: string;
const credentials = { email: "login@example.com", password: "password" };

function post(path: string, body: unknown) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  database = await createTestDatabase();
  const { app } = await import("../app.js");
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No server port");
  baseUrl = `http://127.0.0.1:${address.port}`;
}, 30000);

beforeEach(async () => {
  await database.db.deleteFrom("users").execute();
  await post("/register", { ...credentials, username: "login" });
});

afterAll(async () => {
  try {
    if (server) await promisify(server.close.bind(server))();
  } finally {
    await database?.cleanup();
  }
});

it("logs in, stores a hashed refresh token, and authenticates with cookies", async () => {
  const response = await post("/login", {
    ...credentials,
    email: " LOGIN@EXAMPLE.COM ",
  });
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body).toEqual({
    user: {
      id: expect.any(Number),
      email: credentials.email,
      username: "login",
    },
  });
  const cookies = response.headers.getSetCookie();
  expect(cookies).toHaveLength(2);
  for (const cookie of cookies) {
    expect(cookie).toMatch(/httponly/i);
    expect(cookie).toMatch(/samesite=strict/i);
  }
  const refreshToken = cookies
    .find((cookie) => cookie.startsWith("refreshToken="))!
    .split(";")[0]!
    .slice("refreshToken=".length);
  const stored = await database.db
    .selectFrom("refresh_tokens")
    .selectAll()
    .executeTakeFirstOrThrow();
  expect(stored.token_hash).toBe(hashToken(refreshToken));
  expect(stored.user_id).toBe(body.user.id);
  expect(stored.revoked).toBe(false);
  expect(stored.valid_until.getTime()).toBeGreaterThan(Date.now());
  const protectedResponse = await fetch(`${baseUrl}/me`, {
    headers: {
      Cookie: cookies.map((cookie) => cookie.split(";")[0]).join("; "),
    },
  });
  expect(protectedResponse.status).toBe(200);
  expect(await protectedResponse.json()).toEqual({
    user: { ...body.user, onboardingCompleted: false },
  });
  expect(protectedResponse.headers.getSetCookie()).toEqual([]);
  expect(
    await database.db.selectFrom("refresh_tokens").selectAll().execute(),
  ).toHaveLength(1);
  await database.db.deleteFrom("users").execute();
  expect(
    await database.db.selectFrom("refresh_tokens").selectAll().execute(),
  ).toEqual([]);
});

it.each([
  { ...credentials, email: "missing@example.com" },
  { ...credentials, password: "wrong" },
])("rejects incorrect credentials with the same error", async (input) => {
  const response = await post("/login", input);
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: "Invalid email or password" });
});

it("rejects invalid input and missing or invalid access cookies", async () => {
  expect((await post("/login", {})).status).toBe(400);
  expect((await fetch(`${baseUrl}/me`)).status).toBe(401);
  expect(
    (
      await fetch(`${baseUrl}/me`, {
        headers: { Cookie: "accessToken=invalid" },
      })
    ).status,
  ).toBe(401);
});

it("revokes only the matching refresh token and clears both cookies", async () => {
  const login = await post("/login", credentials);
  await post("/login", credentials);
  const cookies = login.headers.getSetCookie();
  const response = await fetch(`${baseUrl}/logout`, {
    method: "POST",
    headers: {
      Cookie: cookies.map((cookie) => cookie.split(";")[0]).join("; "),
    },
  });
  expect(response.status).toBe(204);
  const cleared = response.headers.getSetCookie();
  expect(cleared).toHaveLength(2);
  expect(cleared).toEqual(
    expect.arrayContaining([
      expect.stringMatching(/^accessToken=;/),
      expect.stringMatching(/^refreshToken=;/),
    ]),
  );
  for (const cookie of cleared) {
    expect(cookie).toMatch(/expires=Thu, 01 Jan 1970/i);
    expect(cookie).toMatch(/path=\//i);
  }
  const tokens = await database.db
    .selectFrom("refresh_tokens")
    .selectAll()
    .execute();
  expect(tokens.filter((token) => token.revoked)).toHaveLength(1);
  expect(tokens.filter((token) => !token.revoked)).toHaveLength(1);
  expect((await fetch(`${baseUrl}/me`)).status).toBe(401);
});

it("allows logout without a token, with an unknown token, or repeatedly", async () => {
  for (const cookie of ["", "refreshToken=unknown", "refreshToken=unknown"]) {
    const response = await fetch(`${baseUrl}/logout`, {
      method: "POST",
      headers: { Cookie: cookie },
    });
    expect(response.status).toBe(204);
  }
});

it.each([false, true])(
  "renews access using the refresh cookie (expired access present: %s)",
  async (includeExpiredAccess) => {
    const login = await post("/login", credentials);
    expect(login.status).toBe(200);
    const { user } = await login.json();
    const refreshCookie = login.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith("refreshToken="))!
      .split(";")[0]!;
    const before = await database.db
      .selectFrom("refresh_tokens")
      .selectAll()
      .executeTakeFirstOrThrow();
    const expired = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
      algorithm: "HS256",
      expiresIn: -1,
    });
    const cookie = includeExpiredAccess
      ? `${refreshCookie}; accessToken=${expired}`
      : refreshCookie;
    const response = await fetch(`${baseUrl}/me`, {
      headers: { Cookie: cookie },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      user: { ...user, onboardingCompleted: false },
    });
    const renewedCookies = response.headers.getSetCookie();
    expect(renewedCookies).toHaveLength(1);
    expect(renewedCookies[0]).toMatch(/^accessToken=.+;.*httponly/i);
    const renewed = renewedCookies[0]!
      .split(";")[0]!
      .slice("accessToken=".length);
    expect(verifyAccessToken(renewed)).toBe(user.id);
    const payload = jwt.decode(renewed);
    if (!payload || typeof payload === "string") throw new Error("Invalid JWT");
    expect(payload.exp! - payload.iat!).toBe(ACCESS_TOKEN_EXPIRES_IN_SECONDS);
    expect(
      await database.db.selectFrom("refresh_tokens").selectAll().execute(),
    ).toEqual([before]);
    const next = await fetch(`${baseUrl}/me`, {
      headers: { Cookie: renewedCookies[0]!.split(";")[0]! },
    });
    expect(next.status).toBe(200);
    expect(next.headers.getSetCookie()).toEqual([]);
  },
);

it.each(["expired", "revoked", "unknown", "deleted user"])(
  "rejects a refresh token that is %s",
  async (state) => {
    const login = await post("/login", credentials);
    expect(login.status).toBe(200);
    let refreshCookie = login.headers
      .getSetCookie()
      .find((cookie) => cookie.startsWith("refreshToken="))!
      .split(";")[0]!;
    if (state === "expired") {
      await database.db
        .updateTable("refresh_tokens")
        .set({ valid_until: new Date(Date.now() - 1000) })
        .execute();
    } else if (state === "revoked") {
      const logout = await fetch(`${baseUrl}/logout`, {
        method: "POST",
        headers: { Cookie: refreshCookie },
      });
      expect(logout.status).toBe(204);
    } else if (state === "deleted user") {
      await database.db.deleteFrom("users").execute();
    } else {
      refreshCookie = "refreshToken=unknown";
    }
    const response = await fetch(`${baseUrl}/me`, {
      headers: { Cookie: refreshCookie },
    });
    expect(response.status).toBe(401);
    expect(response.headers.getSetCookie()).toEqual([
      expect.stringMatching(/^accessToken=;/),
      expect.stringMatching(/^refreshToken=;/),
    ]);
  },
);
