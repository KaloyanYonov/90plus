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
import { weekEnd } from "../utils/weeks.js";
import type { Fixture } from "../services/fixtures.js";

const openFixtures = jest.fn<() => Promise<Fixture[]>>();
const matchesByIds = jest.fn<(ids: number[]) => Promise<Fixture[]>>();
jest.unstable_mockModule("../services/fixtures.js", () => ({
  fetchOpenFixtures: openFixtures,
  fetchMatchesByIds: matchesByIds,
}));

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let userId: number;
let otherUserId: number;
let arsenalId: number;
let chelseaId: number;

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const nextWeek = weekEnd(new Date()).getTime();

function at(offset: number) {
  return new Date(nextWeek + offset).toISOString();
}

function fixture(
  id: number,
  utcDate: string,
  overrides: Partial<Fixture> = {},
): Fixture {
  return {
    id,
    utcDate,
    status: "TIMED",
    matchday: 13,
    competition: { name: "Premier League", code: "PL", emblem: null },
    homeTeam: {
      externalId: 57,
      name: "Arsenal FC",
      shortName: "Arsenal",
      tla: "ARS",
      crestUrl: null,
    },
    awayTeam: {
      externalId: 61,
      name: "Chelsea FC",
      shortName: "Chelsea",
      tla: "CHE",
      crestUrl: null,
    },
    score: { home: null, away: null },
    ...overrides,
  };
}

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

function insertPrediction(values: {
  user: number;
  matchId: number;
  kickoff: Date;
  home: number;
  away: number;
}) {
  return database.db
    .insertInto("predictions")
    .values({
      user_id: values.user,
      match_id: values.matchId,
      competition_code: "PL",
      home_team_id: arsenalId,
      away_team_id: chelseaId,
      kickoff_at: values.kickoff,
      predicted_home: values.home,
      predicted_away: values.away,
    })
    .execute();
}

async function silenceErrors(run: (onError: jest.Mock) => Promise<void>) {
  const { app } = await import("../app.js");
  const onError = jest.fn();
  app.on("error", onError);
  const consoleError = jest
    .spyOn(console, "error")
    .mockImplementation(() => {});
  try {
    await run(onError);
  } finally {
    app.off("error", onError);
    consoleError.mockRestore();
  }
}

beforeAll(async () => {
  database = await createTestDatabase();
  server = await startTestServer();
}, 30000);

beforeEach(async () => {
  openFixtures.mockReset().mockResolvedValue([]);
  matchesByIds.mockReset().mockResolvedValue([]);
  await database.db.deleteFrom("users").execute();
  await database.db.deleteFrom("teams").execute();
  await database.db.deleteFrom("leagues").execute();
  await database.db
    .insertInto("leagues")
    .values({
      external_id: 2021,
      name: "Premier League",
      code: "PL",
      country: "England",
      crest_url: null,
    })
    .execute();
  const teams = await database.db
    .insertInto("teams")
    .values([
      {
        external_id: 57,
        name: "Arsenal FC",
        short_name: "Arsenal",
        tla: "ARS",
        crest_url: null,
      },
      {
        external_id: 61,
        name: "Chelsea FC",
        short_name: "Chelsea",
        tla: "CHE",
        crest_url: null,
      },
    ])
    .returning(["id", "external_id"])
    .execute();
  arsenalId = teams.find((team) => team.external_id === 57)!.id;
  chelseaId = teams.find((team) => team.external_id === 61)!.id;
  const users = await database.db
    .insertInto("users")
    .values([
      {
        email: "predictor@example.com",
        username: "predictor",
        password_hash: "unused",
      },
      {
        email: "rival@example.com",
        username: "rival",
        password_hash: "unused",
      },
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

it("requires authentication on every endpoint without calling the provider", async () => {
  for (const [method, path] of [
    ["GET", "/predictions/fixtures"],
    ["GET", "/me/predictions"],
    ["GET", "/me/predictions/history"],
    ["PUT", "/predictions/1"],
    ["DELETE", "/predictions/1"],
  ] as const) {
    expect(
      (
        await api(path, {
          method,
          user: null,
          body: method === "PUT" ? { home: 1, away: 0 } : undefined,
        })
      ).status,
    ).toBe(401);
  }
  expect(openFixtures).not.toHaveBeenCalled();
  expect(matchesByIds).not.toHaveBeenCalled();
});

it("lists only the week of the next open fixture, with the viewer's predictions and weekly usage", async () => {
  openFixtures.mockResolvedValue([
    fixture(1, at(DAY)),
    fixture(2, at(2 * DAY)),
    fixture(3, at(8 * DAY)),
  ]);
  await insertPrediction({
    user: userId,
    matchId: 1,
    kickoff: new Date(at(DAY)),
    home: 2,
    away: 1,
  });
  await insertPrediction({
    user: userId,
    matchId: 99,
    kickoff: new Date(at(3 * DAY)),
    home: 0,
    away: 0,
  });
  await insertPrediction({
    user: userId,
    matchId: 98,
    kickoff: new Date(at(9 * DAY)),
    home: 0,
    away: 0,
  });
  await insertPrediction({
    user: otherUserId,
    matchId: 2,
    kickoff: new Date(at(2 * DAY)),
    home: 3,
    away: 3,
  });

  const response = await api("/predictions/fixtures");
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.weeklyLimit).toBe(10);
  expect(body.week).toEqual({
    start: new Date(nextWeek).toISOString().slice(0, 10),
    used: 2,
  });
  expect(body.fixtures.map((match: { id: number }) => match.id)).toEqual([
    1, 2,
  ]);
  expect(body.fixtures[0]).toMatchObject({
    id: 1,
    prediction: { home: 2, away: 1 },
  });
  expect(body.fixtures[1].prediction).toBeNull();
});

it("returns no week when nothing is open", async () => {
  const body = await (await api("/predictions/fixtures")).json();
  expect(body).toEqual({ weeklyLimit: 10, week: null, fixtures: [] });
});

it("returns a retryable error when the provider fails", async () => {
  openFixtures.mockRejectedValue(new Error("Provider unavailable"));
  await silenceErrors(async (onError) => {
    const list = await api("/predictions/fixtures");
    expect(list.status).toBe(503);
    expect(await list.json()).toEqual({
      error: "Could not load fixtures. Please try again later.",
    });
    const save = await api("/predictions/1", {
      method: "PUT",
      body: { home: 1, away: 0 },
    });
    expect(save.status).toBe(503);
    expect(onError).toHaveBeenCalledTimes(2);
  });
});

it("creates a prediction, then edits it in place", async () => {
  openFixtures.mockResolvedValue([fixture(7, at(DAY))]);

  const created = await api("/predictions/7", {
    method: "PUT",
    body: { home: 2, away: 1 },
  });
  expect(created.status).toBe(201);
  expect((await created.json()).prediction).toEqual({
    matchId: 7,
    competition: { code: "PL", name: "Premier League" },
    kickoffAt: at(DAY),
    homeTeam: {
      id: arsenalId,
      externalId: 57,
      name: "Arsenal FC",
      shortName: "Arsenal",
      tla: "ARS",
      crestUrl: null,
    },
    awayTeam: {
      id: chelseaId,
      externalId: 61,
      name: "Chelsea FC",
      shortName: "Chelsea",
      tla: "CHE",
      crestUrl: null,
    },
    predicted: { home: 2, away: 1 },
    result: null,
    points: null,
    status: "pending",
  });

  const edited = await api("/predictions/7", {
    method: "PUT",
    body: { home: 0, away: 0 },
  });
  expect(edited.status).toBe(200);
  expect((await edited.json()).prediction.predicted).toEqual({
    home: 0,
    away: 0,
  });
  const rows = await database.db
    .selectFrom("predictions")
    .selectAll()
    .execute();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    user_id: userId,
    predicted_home: 0,
    predicted_away: 0,
  });
});

it.each([
  [{ home: -1, away: 0 }],
  [{ home: 21, away: 0 }],
  [{ home: 1.5, away: 0 }],
  [{ home: "2", away: 0 }],
  [{ home: 1 }],
  [{ home: 1, away: 0, extra: true }],
])("rejects an invalid score %j", async (body) => {
  openFixtures.mockResolvedValue([fixture(7, at(DAY))]);
  const response = await api("/predictions/7", { method: "PUT", body });
  expect(response.status).toBe(400);
  expect(
    await database.db.selectFrom("predictions").selectAll().execute(),
  ).toHaveLength(0);
});

it("refuses to predict a match that has kicked off or is not listed", async () => {
  openFixtures.mockResolvedValue([fixture(7, at(DAY))]);
  const response = await api("/predictions/8", {
    method: "PUT",
    body: { home: 1, away: 0 },
  });
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({
    error: "This match is no longer open for predictions",
  });
});

it("refuses a match whose teams are missing from the catalog", async () => {
  openFixtures.mockResolvedValue([
    fixture(7, at(DAY), {
      awayTeam: {
        externalId: 999,
        name: "Unknown FC",
        shortName: null,
        tla: null,
        crestUrl: null,
      },
    }),
  ]);
  const response = await api("/predictions/7", {
    method: "PUT",
    body: { home: 1, away: 0 },
  });
  expect(response.status).toBe(409);
});

it("caps predictions at 10 per week but still allows edits and other weeks", async () => {
  for (let matchId = 100; matchId < 110; matchId += 1) {
    await insertPrediction({
      user: userId,
      matchId,
      kickoff: new Date(at(DAY + matchId * HOUR)),
      home: 1,
      away: 1,
    });
  }
  await insertPrediction({
    user: otherUserId,
    matchId: 200,
    kickoff: new Date(at(DAY)),
    home: 1,
    away: 1,
  });
  openFixtures.mockResolvedValue([
    fixture(100, at(DAY + 100 * HOUR)),
    fixture(200, at(DAY)),
    fixture(300, at(7 * DAY + HOUR)),
  ]);

  const blocked = await api("/predictions/200", {
    method: "PUT",
    body: { home: 2, away: 0 },
  });
  expect(blocked.status).toBe(409);
  expect(await blocked.json()).toEqual({
    error: "You can predict up to 10 matches per week",
  });

  expect(
    (
      await api("/predictions/100", {
        method: "PUT",
        body: { home: 3, away: 0 },
      })
    ).status,
  ).toBe(200);
  expect(
    (
      await api("/predictions/300", {
        method: "PUT",
        body: { home: 0, away: 1 },
      })
    ).status,
  ).toBe(201);
  expect(
    (
      await api("/predictions/200", {
        method: "PUT",
        body: { home: 2, away: 0 },
        user: otherUserId,
      })
    ).status,
  ).toBe(200);
});

it("does not let concurrent requests exceed the weekly cap", async () => {
  for (let matchId = 100; matchId < 109; matchId += 1) {
    await insertPrediction({
      user: userId,
      matchId,
      kickoff: new Date(at(DAY + matchId * HOUR)),
      home: 1,
      away: 1,
    });
  }
  openFixtures.mockResolvedValue([
    fixture(1, at(DAY)),
    fixture(2, at(2 * DAY)),
    fixture(3, at(3 * DAY)),
  ]);

  const statuses = await Promise.all(
    [1, 2, 3].map(
      async (matchId) =>
        (
          await api(`/predictions/${matchId}`, {
            method: "PUT",
            body: { home: 1, away: 0 },
          })
        ).status,
    ),
  );
  expect(statuses.sort()).toEqual([201, 409, 409]);
  expect(
    await database.db.selectFrom("predictions").selectAll().execute(),
  ).toHaveLength(10);
});

it("deletes an open prediction and frees the slot", async () => {
  await insertPrediction({
    user: userId,
    matchId: 7,
    kickoff: new Date(at(DAY)),
    home: 1,
    away: 0,
  });
  const response = await api("/predictions/7", { method: "DELETE" });
  expect(response.status).toBe(204);
  expect(
    await database.db.selectFrom("predictions").selectAll().execute(),
  ).toHaveLength(0);
  expect((await api("/predictions/7", { method: "DELETE" })).status).toBe(404);
});

it("refuses to delete after kick-off or another user's prediction", async () => {
  await insertPrediction({
    user: userId,
    matchId: 7,
    kickoff: new Date(Date.now() - HOUR),
    home: 1,
    away: 0,
  });
  await insertPrediction({
    user: otherUserId,
    matchId: 8,
    kickoff: new Date(at(DAY)),
    home: 1,
    away: 0,
  });

  const locked = await api("/predictions/7", { method: "DELETE" });
  expect(locked.status).toBe(409);
  expect((await api("/predictions/8", { method: "DELETE" })).status).toBe(404);
  expect(
    await database.db.selectFrom("predictions").selectAll().execute(),
  ).toHaveLength(2);
});

it("settles finished matches for every predictor, voids cancelled ones and is idempotent", async () => {
  const kickedOff = new Date(Date.now() - 3 * HOUR);
  await insertPrediction({
    user: userId,
    matchId: 900,
    kickoff: kickedOff,
    home: 2,
    away: 1,
  });
  await insertPrediction({
    user: otherUserId,
    matchId: 900,
    kickoff: kickedOff,
    home: 1,
    away: 0,
  });
  await insertPrediction({
    user: userId,
    matchId: 901,
    kickoff: kickedOff,
    home: 1,
    away: 1,
  });
  await insertPrediction({
    user: otherUserId,
    matchId: 901,
    kickoff: kickedOff,
    home: 0,
    away: 1,
  });
  await insertPrediction({
    user: userId,
    matchId: 902,
    kickoff: kickedOff,
    home: 0,
    away: 0,
  });
  await insertPrediction({
    user: userId,
    matchId: 903,
    kickoff: new Date(Date.now() - HOUR),
    home: 0,
    away: 0,
  });
  matchesByIds.mockResolvedValue([
    fixture(900, kickedOff.toISOString(), {
      status: "FINISHED",
      score: { home: 2, away: 1 },
    }),
    fixture(901, kickedOff.toISOString(), {
      status: "FINISHED",
      score: { home: 3, away: 2 },
    }),
    fixture(902, kickedOff.toISOString(), { status: "CANCELLED" }),
  ]);

  const response = await api("/me/predictions");
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(matchesByIds).toHaveBeenCalledWith(
    expect.arrayContaining([900, 901, 902]),
  );
  expect(matchesByIds.mock.calls[0]![0]).not.toContain(903);
  expect(body.kalos).toBe(3);
  expect(body.predictions).toEqual([
    expect.objectContaining({
      matchId: 903,
      result: null,
      points: null,
      status: "pending",
    }),
  ]);

  const history = await (await api("/me/predictions/history")).json();
  expect(history.nextCursor).toBeNull();
  expect(history.predictions).toEqual([
    expect.objectContaining({
      matchId: 902,
      result: null,
      points: 0,
      status: "void",
    }),
    expect.objectContaining({
      matchId: 901,
      result: { home: 3, away: 2 },
      points: 0,
      status: "settled",
    }),
    expect.objectContaining({
      matchId: 900,
      result: { home: 2, away: 1 },
      points: 3,
      status: "settled",
    }),
  ]);

  const rival = await (
    await api("/me/predictions", { user: otherUserId })
  ).json();
  expect(rival.kalos).toBe(1);
  const profile = await (
    await api(`/users/${otherUserId}`, { user: otherUserId })
  ).json();
  expect(profile.user.kalos).toBe(1);

  matchesByIds.mockClear();
  const again = await (await api("/me/predictions")).json();
  expect(again.kalos).toBe(3);
  expect(matchesByIds).not.toHaveBeenCalled();
});

it("still returns the last settled state when settlement fails", async () => {
  await insertPrediction({
    user: userId,
    matchId: 900,
    kickoff: new Date(Date.now() - 3 * HOUR),
    home: 2,
    away: 1,
  });
  matchesByIds.mockRejectedValue(new Error("Provider unavailable"));
  await silenceErrors(async (onError) => {
    const response = await api("/me/predictions");
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.kalos).toBe(0);
    expect(body.predictions[0]).toMatchObject({
      matchId: 900,
      status: "pending",
    });
    expect(onError).toHaveBeenCalledWith(expect.any(Error), expect.anything());
  });
});

it("lists active picks soonest first and pages finished ones newest first", async () => {
  const now = Date.now();
  for (const [matchId, offset] of [
    [910, 2 * DAY],
    [911, DAY],
    [920, -3 * DAY],
    [921, -2 * DAY],
    [922, -2 * DAY],
  ] as const) {
    await insertPrediction({
      user: userId,
      matchId,
      kickoff: new Date(now + offset),
      home: 1,
      away: 0,
    });
  }
  await insertPrediction({
    user: otherUserId,
    matchId: 923,
    kickoff: new Date(now - DAY),
    home: 1,
    away: 0,
  });
  await database.db
    .updateTable("predictions")
    .set({ actual_home: 1, actual_away: 0, points: 3, settled_at: new Date() })
    .where("match_id", ">=", 920)
    .execute();

  const active = await (await api("/me/predictions")).json();
  expect(
    active.predictions.map((entry: { matchId: number }) => entry.matchId),
  ).toEqual([911, 910]);

  const first = await (await api("/me/predictions/history?limit=2")).json();
  expect(
    first.predictions.map((entry: { matchId: number }) => entry.matchId),
  ).toEqual([922, 921]);
  expect(first.nextCursor).toEqual(expect.any(String));

  const second = await (
    await api(`/me/predictions/history?limit=2&cursor=${first.nextCursor}`)
  ).json();
  expect(
    second.predictions.map((entry: { matchId: number }) => entry.matchId),
  ).toEqual([920]);
  expect(second.nextCursor).toBeNull();

  for (const query of ["cursor=nope", "limit=0", "limit=51"]) {
    const invalid = await api(`/me/predictions/history?${query}`);
    expect(invalid.status).toBe(400);
  }
});
