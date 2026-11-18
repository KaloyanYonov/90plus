import { z } from "zod";
import { SUPPORTED_COMPETITION_CODES } from "../constants/football.js";

const teamSchema = z.object({
  id: z.number().int(),
  name: z.string().min(1),
  shortName: z.string().nullish(),
  tla: z.string().nullish(),
  crest: z.string().nullish(),
});

const responseSchema = z.object({
  matches: z.array(
    z.object({
      id: z.number().int(),
      utcDate: z.iso.datetime(),
      status: z.string(),
      matchday: z.number().int().nullable(),
      competition: z.object({ name: z.string(), code: z.string() }),
      homeTeam: teamSchema,
      awayTeam: teamSchema,
      score: z.object({
        fullTime: z.object({
          home: z.number().int().nonnegative().nullable(),
          away: z.number().int().nonnegative().nullable(),
        }),
      }),
    }),
  ),
});

type ProviderMatch = z.infer<typeof responseSchema>["matches"][number];

function toMatch(match: ProviderMatch) {
  function toTeam(team: z.infer<typeof teamSchema>) {
    return {
      externalId: team.id,
      name: team.name,
      shortName: team.shortName ?? null,
      tla: team.tla ?? null,
      crestUrl: team.crest ?? null,
    };
  }

  return {
    id: match.id,
    utcDate: match.utcDate,
    status: match.status,
    matchday: match.matchday,
    competition: match.competition,
    homeTeam: toTeam(match.homeTeam),
    awayTeam: toTeam(match.awayTeam),
    score: match.score.fullTime,
  };
}

async function loadTeamMatches(externalId: number) {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY;
  if (!apiKey) throw new Error("FOOTBALL_DATA_API_KEY must be set for My team");

  const now = new Date();
  const from = new Date(now);
  const to = new Date(now);
  from.setUTCDate(from.getUTCDate() - 365);
  to.setUTCDate(to.getUTCDate() + 365);
  const query = new URLSearchParams({
    dateFrom: from.toISOString().slice(0, 10),
    dateTo: to.toISOString().slice(0, 10),
    limit: "500",
  });
  const response = await fetch(
    `https://api.football-data.org/v4/teams/${externalId}/matches?${query}`,
    {
      headers: { "X-Auth-Token": apiKey },
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) {
    throw new Error(
      `football-data.org returned ${response.status} for team matches`,
    );
  }
  const { matches } = responseSchema.parse(await response.json());
  const leagueMatches = matches
    .filter(
      (match) =>
        SUPPORTED_COMPETITION_CODES.some(
          (code) => code === match.competition.code,
        ) &&
        (match.homeTeam.id === externalId || match.awayTeam.id === externalId),
    )
    .sort((a, b) => Date.parse(a.utcDate) - Date.parse(b.utcDate));
  const finished = leagueMatches.filter((match) => match.status === "FINISHED");
  if (
    finished.some(
      (match) =>
        match.score.fullTime.home === null ||
        match.score.fullTime.away === null,
    )
  ) {
    throw new Error(
      "football-data.org returned a finished match without a score",
    );
  }
  const next = leagueMatches.find(
    (match) =>
      (match.status === "SCHEDULED" || match.status === "TIMED") &&
      Date.parse(match.utcDate) >= now.getTime(),
  );

  return {
    nextFixture: next ? toMatch(next) : null,
    results: finished.reverse().slice(0, 10).map(toMatch),
  };
}

type Matches = Awaited<ReturnType<typeof loadTeamMatches>>;
const CACHE_TTL_MS = 5 * 60_000;
const MAX_CACHE_ENTRIES = 128;
const cache = new Map<number, { expiresAt: number; data: Promise<Matches> }>();

export function fetchTeamMatches(externalId: number): Promise<Matches> {
  const cached = cache.get(externalId);
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  const entry = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: loadTeamMatches(externalId).catch((error: unknown) => {
      if (cache.get(externalId) === entry) cache.delete(externalId);
      throw error;
    }),
  };
  cache.set(externalId, entry);
  return entry.data;
}
