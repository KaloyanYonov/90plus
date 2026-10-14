import type { Server } from "node:http";
import { promisify } from "node:util";
import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Server;
let baseUrl: string;
let viewerId: number;
let otherId: number;
let cookieHeader: string;

const viewer = { email: "viewer@example.com", password: "password" };
const other = { email: "other@example.com", password: "password" };

function post(path: string, body: unknown) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function get(path: string, cookie = cookieHeader) {
  return fetch(`${baseUrl}${path}`, { headers: { Cookie: cookie } });
}

function patch(path: string, body: unknown, cookie = cookieHeader) {
  return fetch(`${baseUrl}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie },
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
  await database.db.deleteFrom("teams").execute();

  viewerId = (
    await (await post("/register", { ...viewer, username: "viewer" })).json()
  ).user.id;
  otherId = (
    await (await post("/register", { ...other, username: "other" })).json()
  ).user.id;

  const login = await post("/login", viewer);
  cookieHeader = login.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
});

afterAll(async () => {
  try {
    if (server) await promisify(server.close.bind(server))();
  } finally {
    await database?.cleanup();
  }
});

it("serves a fully set up profile with its favourite team", async () => {
  const arsenal = await database.db
    .insertInto("teams")
    .values({
      external_id: 57,
      name: "Arsenal FC",
      short_name: "Arsenal",
      tla: "ARS",
      crest_url: "https://example.com/arsenal.png",
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.db
    .updateTable("users")
    .set({
      first_name: "Alex",
      last_name: "Smith",
      bio: "Gooner since 2004.",
      profile_picture_url: "https://example.com/alex.png",
      favorite_team_id: arsenal.id,
    })
    .where("id", "=", otherId)
    .execute();

  const response = await get(`/users/${otherId}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    user: {
      id: otherId,
      username: "other",
      firstName: "Alex",
      lastName: "Smith",
      bio: "Gooner since 2004.",
      profilePictureUrl: "https://example.com/alex.png",
      favoriteTeam: {
        id: arsenal.id,
        name: "Arsenal FC",
        shortName: "Arsenal",
        tla: "ARS",
        crestUrl: "https://example.com/arsenal.png",
      },
    },
  });
});

it("serves a profile that has not been set up yet without leaking the email", async () => {
  const response = await get(`/users/${viewerId}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    user: {
      id: viewerId,
      username: "viewer",
      firstName: null,
      lastName: null,
      bio: null,
      profilePictureUrl: null,
      favoriteTeam: null,
    },
  });
});

it("clears the favourite team when the team is deleted", async () => {
  const team = await database.db
    .insertInto("teams")
    .values({
      external_id: 61,
      name: "Chelsea FC",
      short_name: "Chelsea",
      tla: "CHE",
      crest_url: null,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.db
    .updateTable("users")
    .set({ favorite_team_id: team.id })
    .where("id", "=", viewerId)
    .execute();
  await database.db.deleteFrom("teams").where("id", "=", team.id).execute();

  const body = await (await get(`/users/${viewerId}`)).json();

  expect(body.user.favoriteTeam).toBeNull();
});

it("updates only the authenticated user's profile fields", async () => {
  const team = await database.db
    .insertInto("teams")
    .values({
      external_id: 57,
      name: "Arsenal FC",
      short_name: "Arsenal",
      tla: "ARS",
      crest_url: "https://example.com/arsenal.png",
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.db
    .updateTable("users")
    .set({ bio: "Existing bio", first_name: "Alex" })
    .where("id", "=", otherId)
    .execute();

  const response = await patch("/me/profile", {
    bio: null,
    lastName: "Smith",
    favoriteTeamId: team.id,
  });

  expect(response.status).toBe(204);
  const ownProfile = await (await get(`/users/${viewerId}`)).json();
  expect(ownProfile.user).toMatchObject({
    firstName: null,
    lastName: "Smith",
    bio: null,
    favoriteTeam: { id: team.id, name: "Arsenal FC" },
  });
  const otherProfile = await (await get(`/users/${otherId}`)).json();
  expect(otherProfile.user).toMatchObject({
    firstName: "Alex",
    bio: "Existing bio",
    lastName: null,
    favoriteTeam: null,
  });
});

it("rejects invalid profile updates and unauthenticated requests", async () => {
  expect((await patch("/me/profile", { bio: "x".repeat(501) })).status).toBe(
    400,
  );
  expect(
    (await patch("/me/profile", { profilePictureUrl: "javascript:alert(1)" }))
      .status,
  ).toBe(400);
  expect((await patch("/me/profile", { id: otherId, bio: "No" })).status).toBe(
    400,
  );
  expect((await patch("/me/profile", { favoriteTeamId: 999999 })).status).toBe(
    400,
  );
  expect((await patch("/me/profile", { bio: "No" }, "")).status).toBe(401);
});

it("rejects unknown ids, malformed ids, and unauthenticated requests", async () => {
  const missing = await get(`/users/${otherId + 1000}`);
  expect(missing.status).toBe(404);
  expect(await missing.json()).toEqual({ error: "User not found" });

  for (const id of ["0", "-1", "abc", "1e3", "1.5"]) {
    const response = await get(`/users/${id}`);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "User id must be a positive integer",
    });
  }

  expect((await get(`/users/${viewerId}`, "")).status).toBe(401);
});
