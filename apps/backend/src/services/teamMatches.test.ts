import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";

const fetcher = jest.fn<typeof fetch>();
let fetchTeamMatches: typeof import("./teamMatches.js").fetchTeamMatches;
const originalKey = process.env.FOOTBALL_DATA_API_KEY;

function match(id: number, overrides = {}) {
  return {
    id,
    utcDate: "2026-10-20T19:00:00Z",
    status: "FINISHED",
    matchday: 10,
    competition: { name: "Premier League", code: "PL" },
    homeTeam: {
      id: 57,
      name: "Arsenal",
      shortName: "Arsenal",
      tla: "ARS",
      crest: null,
    },
    awayTeam: {
      id: 61,
      name: "Chelsea",
      shortName: "Chelsea",
      tla: "CHE",
      crest: null,
    },
    score: { fullTime: { home: 2, away: 1 } },
    ...overrides,
  };
}

function respond(matches: unknown[]) {
  fetcher.mockImplementation(
    async () => new Response(JSON.stringify({ matches })),
  );
}

beforeEach(async () => {
  jest.resetModules();
  jest.useFakeTimers({ now: new Date("2026-10-27T10:00:00Z") });
  process.env.FOOTBALL_DATA_API_KEY = "test-key";
  fetcher.mockReset();
  jest.spyOn(globalThis, "fetch").mockImplementation(fetcher);
  ({ fetchTeamMatches } = await import("./teamMatches.js"));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  if (originalKey === undefined) delete process.env.FOOTBALL_DATA_API_KEY;
  else process.env.FOOTBALL_DATA_API_KEY = originalKey;
});

it("returns the nearest scheduled domestic fixture and newest 10 league results across seasons", async () => {
  const results = Array.from({ length: 12 }, (_, index) =>
    match(index + 1, {
      utcDate: `2026-10-${String(index + 1).padStart(2, "0")}T19:00:00Z`,
    }),
  );
  respond([
    ...results.reverse(),
    match(20, { utcDate: "2026-11-05T19:00:00Z", status: "SCHEDULED" }),
    match(21, { utcDate: "2026-11-01T19:00:00Z", status: "TIMED" }),
    match(22, { competition: { name: "Champions League", code: "CL" } }),
    match(23, { status: "POSTPONED", utcDate: "2026-10-28T19:00:00Z" }),
    match(24, { status: "CANCELLED" }),
    match(25, { status: "IN_PLAY" }),
    match(26, { status: "TIMED", utcDate: "2026-10-26T19:00:00Z" }),
    match(27, { homeTeam: { id: 1, name: "Another team" } }),
    match(28, {
      status: "TIMED",
      utcDate: "2026-10-28T19:00:00Z",
      competition: { name: "Champions League", code: "CL" },
    }),
  ]);
  const data = await fetchTeamMatches(57);
  expect(data.nextFixture?.id).toBe(21);
  expect(data.results.map((result) => result.id)).toEqual([
    12, 11, 10, 9, 8, 7, 6, 5, 4, 3,
  ]);
  expect(data.results[0]).toMatchObject({
    homeTeam: { externalId: 57, crestUrl: null },
    score: { home: 2, away: 1 },
  });
  expect(fetcher).toHaveBeenCalledWith(
    "https://api.football-data.org/v4/teams/57/matches?dateFrom=2025-10-27&dateTo=2027-10-27&limit=500",
    {
      headers: { "X-Auth-Token": "test-key" },
      signal: expect.any(AbortSignal),
    },
  );
});

it("handles an empty match list and fewer than 10 results", async () => {
  respond([]);
  expect(await fetchTeamMatches(57)).toEqual({
    nextFixture: null,
    results: [],
  });
  respond([match(1)]);
  expect((await fetchTeamMatches(61)).results).toHaveLength(1);
});

it("shares in-flight and cached requests per team, refreshing after five minutes", async () => {
  respond([]);
  await Promise.all([fetchTeamMatches(57), fetchTeamMatches(57)]);
  await fetchTeamMatches(57);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await fetchTeamMatches(61);
  expect(fetcher).toHaveBeenCalledTimes(2);
  jest.advanceTimersByTime(5 * 60_000);
  await fetchTeamMatches(57);
  expect(fetcher).toHaveBeenCalledTimes(3);
});

it.each([403, 429, 500])(
  "does not cache provider errors (%s) and allows retries",
  async (status) => {
    fetcher.mockResolvedValueOnce(new Response("", { status }));
    await expect(fetchTeamMatches(57)).rejects.toThrow(`returned ${status}`);
    respond([]);
    expect(await fetchTeamMatches(57)).toEqual({
      nextFixture: null,
      results: [],
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  },
);

it.each([
  {},
  { matches: [match(1, { utcDate: "invalid" })] },
  { matches: [match(1, { score: { fullTime: { home: null, away: null } } })] },
])(
  "rejects malformed or incomplete provider data instead of reporting empty results",
  async (body) => {
    fetcher.mockResolvedValue(new Response(JSON.stringify(body)));
    await expect(fetchTeamMatches(57)).rejects.toThrow();
  },
);

it("surfaces network failures and missing configuration", async () => {
  fetcher.mockRejectedValueOnce(new Error("Network unavailable"));
  await expect(fetchTeamMatches(57)).rejects.toThrow("Network unavailable");
  delete process.env.FOOTBALL_DATA_API_KEY;
  await expect(fetchTeamMatches(57)).rejects.toThrow("FOOTBALL_DATA_API_KEY");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("bounds the cache size", async () => {
  respond([]);
  for (let id = 1; id <= 129; id++) await fetchTeamMatches(id);
  await fetchTeamMatches(1);
  expect(fetcher).toHaveBeenCalledTimes(130);
});
