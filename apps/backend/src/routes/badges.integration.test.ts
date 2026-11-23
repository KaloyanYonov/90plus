import {
  afterAll,
  beforeAll,
  beforeEach,
  expect,
  it,
  jest,
} from "@jest/globals";
import { createTestDatabase } from "../test/database.js";
import { startTestServer } from "../test/server.js";
import { signAccessToken } from "../utils/jwt.js";
import type { Fixture } from "../services/fixtures.js";

const matchesByIds = jest.fn<(ids: number[]) => Promise<Fixture[]>>();
jest.unstable_mockModule("../services/fixtures.js", () => ({
  fetchOpenFixtures: jest.fn(),
  fetchMatchesByIds: matchesByIds,
}));

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let userId: number;
let otherUserId: number;
let teamIds: [number, number];
let nextMatchId = 1;

const HOUR = 60 * 60_000;

function api(
  path: string,
  options: { method?: string; body?: unknown; user?: number | null } = {},
) {
  const user = options.user === undefined ? userId : options.user;
  return fetch(`${server.baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      ...(user === null
        ? {}
        : { Cookie: `accessToken=${signAccessToken(user)}` }),
      ...(options.body === undefined
        ? {}
        : { "Content-Type": "application/json" }),
    },
    body: options.body === undefined ? null : JSON.stringify(options.body),
  });
}

function earn(points: number | null, user = userId) {
  return database.db
    .insertInto("predictions")
    .values({
      user_id: user,
      match_id: nextMatchId++,
      competition_code: "PL",
      home_team_id: teamIds[0],
      away_team_id: teamIds[1],
      kickoff_at: new Date(Date.now() - 3 * HOUR),
      predicted_home: 2,
      predicted_away: 1,
      actual_home: points === null ? null : 2,
      actual_away: points === null ? null : 1,
      points,
      settled_at: points === null ? null : new Date(),
    })
    .returning("match_id")
    .executeTakeFirstOrThrow();
}

function buy(badgeId: string, user: number | null = userId) {
  return api(`/me/badges/${badgeId}`, { method: "POST", user });
}

function feature(badgeId: unknown) {
  return api("/me/featured-badge", { method: "PUT", body: { badgeId } });
}

beforeAll(async () => {
  database = await createTestDatabase();
  server = await startTestServer();
}, 30000);

beforeEach(async () => {
  matchesByIds.mockReset().mockResolvedValue([]);
  await database.db.deleteFrom("users").execute();
  await database.db.deleteFrom("teams").execute();
  const teams = await database.db
    .insertInto("teams")
    .values([
      {
        external_id: 57,
        name: "Arsenal FC",
        short_name: null,
        tla: null,
        crest_url: null,
      },
      {
        external_id: 61,
        name: "Chelsea FC",
        short_name: null,
        tla: null,
        crest_url: null,
      },
    ])
    .returning("id")
    .execute();
  teamIds = [teams[0]!.id, teams[1]!.id];
  const users = await database.db
    .insertInto("users")
    .values([
      { email: "buyer@example.com", username: "buyer", password_hash: "x" },
      { email: "other@example.com", username: "other", password_hash: "x" },
    ])
    .returning("id")
    .execute();
  userId = users[0]!.id;
  otherUserId = users[1]!.id;
});

afterAll(async () => {
  try {
    await server?.close();
  } finally {
    await database?.cleanup();
  }
});

it("requires authentication on every badge endpoint", async () => {
  expect((await api("/me/badges", { user: null })).status).toBe(401);
  expect((await buy("beginner", null)).status).toBe(401);
  expect(
    (
      await api("/me/featured-badge", {
        method: "PUT",
        body: { badgeId: null },
        user: null,
      })
    ).status,
  ).toBe(401);
});

it("lists the shop with prices, nothing owned and no featured badge for a new user", async () => {
  const response = await api("/me/badges");
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.kalos).toBe(0);
  expect(body.featuredBadgeId).toBeNull();
  expect(body.badges).toHaveLength(8);
  expect(body.badges[0]).toEqual({
    id: "beginner",
    name: "Beginner",
    icon: "whistle",
    image: "/badges/beginner.webp",
    price: 50,
    owned: false,
  });
  expect(body.badges.at(-1)).toMatchObject({
    id: "pep-guardiola",
    price: 10000,
  });
});

it("buys a badge in any order, spends the Kalos everywhere and features the first purchase", async () => {
  for (let index = 0; index < 40; index += 1) await earn(3);

  const response = await buy("mikel-arteta");
  expect(response.status).toBe(201);
  const body = await response.json();
  expect(body.kalos).toBe(20);
  expect(body.featuredBadgeId).toBe("mikel-arteta");
  expect(
    body.badges.find((badge: { id: string }) => badge.id === "mikel-arteta")
      .owned,
  ).toBe(true);
  expect(
    body.badges.find((badge: { id: string }) => badge.id === "beginner").owned,
  ).toBe(false);

  expect((await (await api("/me/predictions")).json()).kalos).toBe(20);
  const profile = await (await api(`/users/${userId}`)).json();
  expect(profile.user.kalos).toBe(20);
  expect(profile.user.featuredBadge).toEqual({
    id: "mikel-arteta",
    name: "Mikel Arteta",
    icon: "target",
    image: "/badges/arteta.webp",
  });

  await earn(40);
  expect((await buy("beginner")).status).toBe(201);
  expect((await (await api("/me/badges")).json()).featuredBadgeId).toBe(
    "mikel-arteta",
  );
});

it("refuses a purchase without enough Kalos, a repeat purchase and an unknown badge", async () => {
  await earn(3);
  const poor = await buy("beginner");
  expect(poor.status).toBe(409);
  expect(await poor.json()).toEqual({ error: "You need 47 more Kalos" });

  for (let index = 0; index < 20; index += 1) await earn(3);
  expect((await buy("beginner")).status).toBe(201);
  const again = await buy("beginner");
  expect(again.status).toBe(409);
  expect(await again.json()).toEqual({ error: "You already own this badge" });
  expect((await (await api("/me/badges")).json()).kalos).toBe(13);

  expect((await buy("not-a-badge")).status).toBe(404);
  expect(
    await database.db.selectFrom("user_badges").selectAll().execute(),
  ).toHaveLength(1);
});

it("does not let concurrent purchases overspend", async () => {
  for (let index = 0; index < 34; index += 1) await earn(3);
  const statuses = await Promise.all(
    ["beginner", "mikel-arteta"].map(async (id) => (await buy(id)).status),
  );
  expect(statuses.sort()).toEqual([201, 409]);
  expect((await (await api("/me/badges")).json()).kalos).toBeGreaterThanOrEqual(
    0,
  );
});

it("counts newly settled predictions towards the balance before showing the shop", async () => {
  for (let index = 0; index < 16; index += 1) await earn(3);
  const { match_id } = await earn(null);
  matchesByIds.mockResolvedValue([
    {
      id: match_id,
      utcDate: new Date(Date.now() - 3 * HOUR).toISOString(),
      status: "FINISHED",
      matchday: 1,
      competition: { name: "Premier League", code: "PL", emblem: null },
      homeTeam: {
        externalId: 57,
        name: "Arsenal FC",
        shortName: null,
        tla: null,
        crestUrl: null,
      },
      awayTeam: {
        externalId: 61,
        name: "Chelsea FC",
        shortName: null,
        tla: null,
        crestUrl: null,
      },
      score: { home: 2, away: 1 },
    },
  ]);
  expect((await (await api("/me/badges")).json()).kalos).toBe(51);
});

it("switches or clears the featured badge, but only to a badge you own", async () => {
  for (let index = 0; index < 50; index += 1) await earn(3);
  await buy("beginner");
  await buy("mikel-arteta");
  await earn(100, otherUserId);
  await buy("unai-emery", otherUserId);

  const switched = await feature("mikel-arteta");
  expect(switched.status).toBe(200);
  expect((await switched.json()).featuredBadgeId).toBe("mikel-arteta");

  const notOwned = await feature("unai-emery");
  expect(notOwned.status).toBe(409);
  expect(await notOwned.json()).toEqual({
    error: "You can only show a badge you own",
  });
  expect((await feature("not-a-badge")).status).toBe(404);
  expect((await feature(42)).status).toBe(400);

  const cleared = await feature(null);
  expect(cleared.status).toBe(200);
  expect((await cleared.json()).featuredBadgeId).toBeNull();
  const profile = await (await api(`/users/${userId}`)).json();
  expect(profile.user.featuredBadge).toBeNull();
});
