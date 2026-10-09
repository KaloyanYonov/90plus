import { db } from "../db.js";
import {
  linkTeamToLeague,
  upsertLeague,
  upsertTeam,
  type LeagueInput,
  type TeamInput,
} from "../repositories/teams.js";
import { SUPPORTED_COMPETITION_CODES } from "../constants/football.js";

const API_URL = "https://api.football-data.org/v4";
const REQUEST_INTERVAL_MS = 6_500;

interface CompetitionTeamsResponse {
  competition: {
    id: number;
    name: string;
    code: string;
    area?: { name?: string } | null;
    emblem?: string | null;
  };
  season: { startDate?: string | null };
  teams: Array<{
    id: number;
    name: string;
    shortName?: string | null;
    tla?: string | null;
    crest?: string | null;
  }>;
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function parseCompetitionResponse(
  value: unknown,
  code: string,
): { league: LeagueInput; season: number; teams: TeamInput[] } {
  const data = value as CompetitionTeamsResponse;
  const season = Number(data.season?.startDate?.slice(0, 4));
  if (
    !data.competition ||
    !Number.isInteger(data.competition.id) ||
    !data.competition.name ||
    !data.competition.code ||
    !Number.isInteger(season) ||
    !Array.isArray(data.teams)
  ) {
    throw new Error(`Invalid teams response for competition ${code}`);
  }

  return {
    league: {
      external_id: data.competition.id,
      name: data.competition.code === "PD" ? "La Liga" : data.competition.name,
      code: data.competition.code,
      country: data.competition.area?.name ?? null,
      crest_url: data.competition.emblem ?? null,
    },
    season,
    teams: data.teams.map((team) => {
      if (!Number.isInteger(team.id) || !team.name) {
        throw new Error(`Invalid team in competition ${code}`);
      }
      return {
        external_id: team.id,
        name: team.name,
        short_name: team.shortName ?? null,
        tla: team.tla ?? null,
        crest_url: team.crest ?? null,
      };
    }),
  };
}

export async function syncFootballData(
  options: {
    apiKey?: string;
    competitionCodes?: string[];
    fetcher?: typeof fetch;
    delay?: (milliseconds: number) => Promise<unknown>;
  } = {},
) {
  const apiKey = options.apiKey ?? process.env.FOOTBALL_DATA_API_KEY;
  if (!apiKey) {
    throw new Error("FOOTBALL_DATA_API_KEY must be set to sync teams");
  }

  const codes = options.competitionCodes ?? SUPPORTED_COMPETITION_CODES;
  const fetcher = options.fetcher ?? fetch;
  const delay = options.delay ?? wait;
  const competitions: Array<{
    league: LeagueInput;
    season: number;
    teams: TeamInput[];
  }> = [];

  for (const [index, code] of codes.entries()) {
    if (index > 0) await delay(REQUEST_INTERVAL_MS);
    const response = await fetcher(
      `${API_URL}/competitions/${encodeURIComponent(code)}/teams`,
      { headers: { "X-Auth-Token": apiKey } },
    );
    if (!response.ok) {
      throw new Error(
        `football-data.org returned ${response.status} for ${code}`,
      );
    }
    competitions.push(parseCompetitionResponse(await response.json(), code));
  }

  await db.transaction().execute(async (transaction) => {
    for (const competition of competitions) {
      const leagueId = await upsertLeague(transaction, competition.league);
      for (const team of competition.teams) {
        const teamId = await upsertTeam(transaction, team);
        await linkTeamToLeague(
          transaction,
          teamId,
          leagueId,
          competition.season,
        );
      }
    }
  });

  return {
    leagues: competitions.length,
    teams: competitions.reduce(
      (total, competition) => total + competition.teams.length,
      0,
    ),
  };
}
