import type { Server } from "node:http";
import { promisify } from "node:util";
import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";
import { hashToken } from "../utils/jwt.js";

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
    user: {
      ...body.user,
      onboarded: false,
      first_name: null,
      last_name: null,
      favorite_team_id: null,
      profile_picture_url: null,
    },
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

it("completes onboarding once for an authenticated user", async () => {
  const league = await database.db
    .insertInto("leagues")
    .values({
      external_id: 2021,
      name: "Premier League",
      code: "PL",
      country: "England",
      crest_url: null,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  const team = await database.db
    .insertInto("teams")
    .values({
      external_id: 57,
      name: "Arsenal FC",
      short_name: "Arsenal",
      tla: "ARS",
      crest_url: null,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.db
    .insertInto("team_leagues")
    .values({ team_id: team.id, league_id: league.id, season: 2026 })
    .execute();

  const login = await post("/login", credentials);
  const cookie = login
    .headers.getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const response = await fetch(`${baseUrl}/me/onboarding`, {
    method: "PATCH",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: "  Alex ",
      lastName: "Smith ",
      favoriteTeamId: team.id,
      profilePictureUrl: "",
    }),
  });

  expect(response.status).toBe(200);
  expect((await response.json()).user).toMatchObject({
    onboarded: true,
    first_name: "Alex",
    last_name: "Smith",
    favorite_team_id: team.id,
    profile_picture_url: null,
  });
  const repeated = await fetch(`${baseUrl}/me/onboarding`, {
    method: "PATCH",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: "Alex",
      lastName: "Smith",
      favoriteTeamId: team.id,
    }),
  });
  expect(repeated.status).toBe(409);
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
