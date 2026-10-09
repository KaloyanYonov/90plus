import type { Server } from "node:http";
import { promisify } from "node:util";
import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { SUPPORTED_COMPETITION_CODES } from "../constants/football.js";
import { createTestDatabase } from "../test/database.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  database = await createTestDatabase();
  const { app } = await import("../app.js");
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("No server port");
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
}, 30000);

beforeEach(async () => {
  await database.db.deleteFrom("teams").execute();
  await database.db.deleteFrom("leagues").execute();

  const premierLeague = await database.db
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
  const championsLeague = await database.db
    .insertInto("leagues")
    .values({
      external_id: 2001,
      name: "UEFA Champions League",
      code: "CL",
      country: "Europe",
      crest_url: null,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  const arsenal = await database.db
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
    .values([
      { team_id: arsenal.id, league_id: premierLeague.id, season: 2026 },
      { team_id: arsenal.id, league_id: championsLeague.id, season: 2026 },
    ])
    .execute();
});

afterAll(async () => {
  try {
    if (server) await promisify(server.close.bind(server))();
  } finally {
    await database?.cleanup();
  }
});

it("serves supported leagues and filterable teams", async () => {
  const leaguesResponse = await fetch(`${baseUrl}/leagues`);
  expect(leaguesResponse.status).toBe(200);
  expect(await leaguesResponse.json()).toEqual({
    leagues: [
      {
        id: expect.any(Number),
        name: "Premier League",
        code: "PL",
        country: "England",
        crestUrl: null,
      },
    ],
  });

  const response = await fetch(`${baseUrl}/teams`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    teams: [
      {
        id: expect.any(Number),
        name: "Arsenal FC",
        shortName: "Arsenal",
        tla: "ARS",
        crestUrl: null,
        leagues: [
          {
            id: expect.any(Number),
            name: "Premier League",
            code: "PL",
            season: 2026,
          },
        ],
      },
    ],
  });

  const filtered = await fetch(`${baseUrl}/teams?league=PL`);
  expect(filtered.status).toBe(200);
  const body = await filtered.json();
  expect(body.teams).toHaveLength(1);
  expect(body.teams[0].leagues).toEqual([
    {
      id: expect.any(Number),
      name: "Premier League",
      code: "PL",
      season: 2026,
    },
  ]);

  const unsupported = await fetch(`${baseUrl}/teams?league=CL`);
  expect(await unsupported.json()).toEqual({ teams: [] });
  const repeated = await fetch(`${baseUrl}/teams?league=PL&league=CL`);

  expect(repeated.status).toBe(400);
  expect(await repeated.json()).toEqual({
    error: "League must be a single competition code",
  });
});

it("syncs provider data idempotently using the API token header", async () => {
  const requests: Array<{ url: string; token: string | undefined }> = [];
  const fetcher: typeof fetch = async (input, init) => {
    requests.push({
      url: String(input),
      token: new Headers(init?.headers).get("X-Auth-Token") ?? undefined,
    });
    return new Response(
      JSON.stringify({
        competition: {
          id: 2021,
          name: "Premier League",
          code: "PL",
          area: { name: "England" },
          emblem: "https://example.com/pl.png",
        },
        season: { startDate: "2026-08-01" },
        teams: [
          {
            id: 57,
            name: "Arsenal FC",
            shortName: "Arsenal",
            tla: "ARS",
            crest: "https://example.com/arsenal.png",
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
  expect(SUPPORTED_COMPETITION_CODES).toEqual(["PD", "SA", "PL", "FL1", "BL1"]);
  const { syncFootballData } = await import("../services/footballData.js");
  const options = {
    apiKey: "test-api-key",
    competitionCodes: ["PL"],
    fetcher,
  };

  expect(await syncFootballData(options)).toEqual({ leagues: 1, teams: 1 });
  expect(await syncFootballData(options)).toEqual({ leagues: 1, teams: 1 });
  expect(requests).toEqual([
    {
      url: "https://api.football-data.org/v4/competitions/PL/teams",
      token: "test-api-key",
    },
    {
      url: "https://api.football-data.org/v4/competitions/PL/teams",
      token: "test-api-key",
    },
  ]);
  expect(
    await database.db.selectFrom("leagues").selectAll().execute(),
  ).toHaveLength(2);
  expect(
    await database.db.selectFrom("teams").selectAll().execute(),
  ).toHaveLength(1);
  expect(
    await database.db.selectFrom("team_leagues").selectAll().execute(),
  ).toHaveLength(2);
});
