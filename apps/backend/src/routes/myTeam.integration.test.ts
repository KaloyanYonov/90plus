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

const matches =
  jest.fn<
    (externalId: number) => Promise<{ nextFixture: null; results: [] }>
  >();
jest.unstable_mockModule("../services/teamMatches.js", () => ({
  fetchTeamMatches: matches,
}));

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let userId: number;
let teamId: number;

function request(cookie = `accessToken=${signAccessToken(userId)}`) {
  return fetch(`${server.baseUrl}/me/team`, { headers: { Cookie: cookie } });
}

beforeAll(async () => {
  database = await createTestDatabase();
  server = await startTestServer();
}, 30000);

beforeEach(async () => {
  matches.mockReset().mockResolvedValue({ nextFixture: null, results: [] });
  await database.db.deleteFrom("users").execute();
  await database.db.deleteFrom("teams").execute();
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
  teamId = team.id;
  const user = await database.db
    .insertInto("users")
    .values({
      email: "myteam@example.com",
      username: "myteam",
      password_hash: "unused",
      favorite_team_id: teamId,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  userId = user.id;
});

afterAll(async () => {
  try {
    await server?.close();
  } finally {
    await database?.cleanup();
  }
});

it("requires authentication without calling the provider", async () => {
  expect((await request("")).status).toBe(401);
  expect(matches).not.toHaveBeenCalled();
});

it("loads only the authenticated user's favorite team using its external ID", async () => {
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    team: {
      id: teamId,
      externalId: 57,
      name: "Arsenal FC",
      shortName: "Arsenal",
      tla: "ARS",
      crestUrl: null,
    },
    nextFixture: null,
    results: [],
  });
  expect(matches).toHaveBeenCalledWith(57);
});

it("does not call the provider for a user without a favorite team", async () => {
  await database.db
    .updateTable("users")
    .set({ favorite_team_id: null })
    .where("id", "=", userId)
    .execute();
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    team: null,
    nextFixture: null,
    results: [],
  });
  expect(matches).not.toHaveBeenCalled();
});

it("reflects a changed favorite team on the next request", async () => {
  const other = await database.db
    .insertInto("teams")
    .values({
      external_id: 86,
      name: "Real Madrid",
      short_name: null,
      tla: null,
      crest_url: null,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  await request();
  await database.db
    .updateTable("users")
    .set({ favorite_team_id: other.id })
    .where("id", "=", userId)
    .execute();
  const response = await request();
  expect((await response.json()).team).toMatchObject({
    id: other.id,
    externalId: 86,
  });
  expect(matches).toHaveBeenLastCalledWith(86);
});

it("returns a retryable error instead of empty results when the provider fails", async () => {
  matches.mockRejectedValueOnce(new Error("Provider unavailable"));
  const { app } = await import("../app.js");
  const onError = jest.fn();
  app.on("error", onError);
  const consoleError = jest
    .spyOn(console, "error")
    .mockImplementation(() => {});
  try {
    const response = await request();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "Could not load your team's matches. Please try again later.",
    });
    expect(onError).toHaveBeenCalledWith(expect.any(Error), expect.anything());
  } finally {
    app.off("error", onError);
    consoleError.mockRestore();
  }
});
