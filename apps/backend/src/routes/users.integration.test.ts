import type { Server } from "node:http";
import { promisify } from "node:util";
import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { stubCloudinary, png } from "../test/cloudinary.js";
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

function upload(path: string, body: BodyInit, cookie = cookieHeader) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "image/png", Cookie: cookie },
    body,
  });
}

const cloudinary = stubCloudinary();
const uploadedUrl = cloudinary.url;

beforeAll(async () => {
  database = await createTestDatabase();
  const { app } = await import("../app.js");
  app.on("error", () => {});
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
  cloudinary.reset();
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
    cloudinary.restore();
    await database?.cleanup();
  }
});

it("serves a fully set up profile with its favourite team and hides its Kalos", async () => {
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
      followerCount: 0,
      followingCount: 0,
      isFollowing: false,
      kalos: null,
      featuredBadge: null,
      firstName: "Alex",
      lastName: "Smith",
      bio: "Gooner since 2004.",
      profilePictureUrl: "https://example.com/alex.png",
      coverPictureUrl: null,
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
      followerCount: 0,
      followingCount: 0,
      isFollowing: false,
      kalos: 0,
      featuredBadge: null,
      firstName: null,
      lastName: null,
      bio: null,
      profilePictureUrl: null,
      coverPictureUrl: null,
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

it("completes onboarding and saves optional fields through the profile endpoint", async () => {
  expect((await (await get("/me")).json()).user.onboardingCompleted).toBe(
    false,
  );
  const response = await patch("/me/profile", {
    onboardingCompleted: true,
    firstName: " Alex ",
    lastName: null,
    favoriteTeamId: null,
  });

  expect(response.status).toBe(204);
  expect((await (await get("/me")).json()).user.onboardingCompleted).toBe(true);
  expect((await (await get(`/users/${viewerId}`)).json()).user).toMatchObject({
    firstName: "Alex",
    lastName: null,
    favoriteTeam: null,
  });
  const otherUser = await database.db
    .selectFrom("users")
    .select("onboarding_completed")
    .where("id", "=", otherId)
    .executeTakeFirstOrThrow();
  expect(otherUser.onboarding_completed).toBe(false);

  const login = await post("/login", viewer);
  const newCookies = login.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
  expect(
    (await (await get("/me", newCookies)).json()).user.onboardingCompleted,
  ).toBe(true);
});

it("persists skipping onboarding without modifying other profile fields", async () => {
  await database.db
    .updateTable("users")
    .set({ first_name: "Alex", bio: "Existing bio" })
    .where("id", "=", viewerId)
    .execute();

  expect(
    (await patch("/me/profile", { onboardingCompleted: true })).status,
  ).toBe(204);
  expect((await (await get("/me")).json()).user.onboardingCompleted).toBe(true);
  expect((await (await get(`/users/${viewerId}`)).json()).user).toMatchObject({
    firstName: "Alex",
    bio: "Existing bio",
  });
  expect(cloudinary.calls).toEqual([]);

  expect((await patch("/me/profile", { firstName: null })).status).toBe(204);
  expect((await (await get("/me")).json()).user.onboardingCompleted).toBe(true);
  expect(
    (await patch("/me/profile", { onboardingCompleted: false })).status,
  ).toBe(400);
});

it("does not complete onboarding when profile validation fails", async () => {
  expect(
    (
      await patch("/me/profile", {
        onboardingCompleted: true,
        favoriteTeamId: 999999,
      })
    ).status,
  ).toBe(400);
  expect((await (await get("/me")).json()).user.onboardingCompleted).toBe(
    false,
  );
  expect(
    (await patch("/me/profile", { onboardingCompleted: true }, "")).status,
  ).toBe(401);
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

it("uploads an image without touching the profile until it is saved", async () => {
  const response = await upload("/images/avatar", png());

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    url: uploadedUrl(`90plus/avatars/${viewerId}`),
    publicId: `90plus/avatars/${viewerId}`,
  });
  expect(cloudinary.calls).toEqual([
    { endpoint: "upload", publicId: `90plus/avatars/${viewerId}` },
  ]);

  const beforeSaving = await (await get(`/users/${viewerId}`)).json();
  expect(beforeSaving.user.profilePictureUrl).toBeNull();

  const saved = await patch("/me/profile", {
    profilePictureUrl: uploadedUrl(`90plus/avatars/${viewerId}`),
  });

  expect(saved.status).toBe(204);
  const profile = await (await get(`/users/${viewerId}`)).json();
  expect(profile.user.profilePictureUrl).toBe(
    uploadedUrl(`90plus/avatars/${viewerId}`),
  );
  expect(profile.user.coverPictureUrl).toBeNull();
});

it("clears a saved cover and deletes it from Cloudinary", async () => {
  await upload("/images/cover", png());
  await patch("/me/profile", {
    coverPictureUrl: uploadedUrl(`90plus/covers/${viewerId}`),
  });

  const response = await patch("/me/profile", { coverPictureUrl: null });

  expect(response.status).toBe(204);
  expect(cloudinary.calls.at(-1)).toEqual({
    endpoint: "destroy",
    publicId: `90plus/covers/${viewerId}`,
  });
  const profile = await (await get(`/users/${viewerId}`)).json();
  expect(profile.user.coverPictureUrl).toBeNull();
});

it("only saves image URLs the user uploaded", async () => {
  const cases = [
    uploadedUrl(`90plus/avatars/${otherId}`),
    uploadedUrl(`90plus/covers/${viewerId}`),
    `https://evil.example.com/90plus/avatars/${viewerId}.png`,
    "https://res.cloudinary.com/other-cloud/image/upload/v1/90plus/avatars/1.png",
  ];

  for (const profilePictureUrl of cases) {
    const response = await patch("/me/profile", { profilePictureUrl });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Image must be one you uploaded",
    });
  }

  const profile = await (await get(`/users/${viewerId}`)).json();
  expect(profile.user.profilePictureUrl).toBeNull();
});

it("rejects uploads that are not an image, empty, or too large", async () => {
  const notAnImage = await upload("/images/avatar", Buffer.from("<script>"));
  expect(notAnImage.status).toBe(400);
  expect(await notAnImage.json()).toEqual({
    error: "Image must be a JPEG, PNG or WebP file",
  });

  const empty = await upload("/images/avatar", Buffer.alloc(0));
  expect(empty.status).toBe(400);
  expect(await empty.json()).toEqual({ error: "No image was uploaded" });

  const tooLarge = await upload("/images/avatar", png(5 * 1024 * 1024));
  expect(tooLarge.status).toBe(413);
  expect(await tooLarge.json()).toEqual({
    error: "Image must be smaller than 5MB",
  });

  expect(cloudinary.calls).toEqual([]);
});

it("reports a failed upload without saving anything", async () => {
  cloudinary.status = 500;

  const response = await upload("/images/avatar", png());

  expect(response.status).toBe(502);
  expect(await response.json()).toEqual({
    error: "Could not store the image. Please try again.",
  });
  const profile = await (await get(`/users/${viewerId}`)).json();
  expect(profile.user.profilePictureUrl).toBeNull();
});

it("rejects uploads without a session", async () => {
  expect((await upload("/images/avatar", png(), "")).status).toBe(401);
  expect(cloudinary.calls).toEqual([]);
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
