import type { Kysely, Transaction } from "kysely";
import { db, type Database } from "../db.js";
import { SUPPORTED_COMPETITION_CODES } from "../constants/football.js";

type Executor = Kysely<Database> | Transaction<Database>;

export function findFavoriteTeam(userId: number) {
  return db
    .selectFrom("users")
    .innerJoin("teams", "teams.id", "users.favorite_team_id")
    .select([
      "teams.id",
      "teams.external_id",
      "teams.name",
      "teams.short_name",
      "teams.tla",
      "teams.crest_url",
    ])
    .where("users.id", "=", userId)
    .executeTakeFirst();
}

export interface LeagueInput {
  external_id: number;
  name: string;
  code: string;
  country: string | null;
  crest_url: string | null;
}

export interface TeamInput {
  external_id: number;
  name: string;
  short_name: string | null;
  tla: string | null;
  crest_url: string | null;
}

export function findTeamsByExternalIds(externalIds: number[]) {
  return db
    .selectFrom("teams")
    .select(["id", "external_id"])
    .where("external_id", "in", externalIds)
    .execute();
}

export function findTeamById(id: number) {
  return db
    .selectFrom("teams")
    .select("id")
    .where("id", "=", id)
    .executeTakeFirst();
}

export async function upsertLeague(executor: Executor, league: LeagueInput) {
  const result = await executor
    .insertInto("leagues")
    .values(league)
    .onConflict((conflict) =>
      conflict.column("external_id").doUpdateSet({
        name: league.name,
        code: league.code,
        country: league.country,
        crest_url: league.crest_url,
      }),
    )
    .returning("id")
    .executeTakeFirstOrThrow();

  return result.id;
}

export async function upsertTeam(executor: Executor, team: TeamInput) {
  const result = await executor
    .insertInto("teams")
    .values(team)
    .onConflict((conflict) =>
      conflict.column("external_id").doUpdateSet({
        name: team.name,
        short_name: team.short_name,
        tla: team.tla,
        crest_url: team.crest_url,
      }),
    )
    .returning("id")
    .executeTakeFirstOrThrow();

  return result.id;
}

export function linkTeamToLeague(
  executor: Executor,
  teamId: number,
  leagueId: number,
  season: number,
) {
  return executor
    .insertInto("team_leagues")
    .values({ team_id: teamId, league_id: leagueId, season })
    .onConflict((conflict) =>
      conflict.columns(["team_id", "league_id", "season"]).doNothing(),
    )
    .execute();
}

export function listLeagues() {
  return db
    .selectFrom("leagues")
    .select(["id", "name", "code", "country", "crest_url"])
    .where("code", "in", [...SUPPORTED_COMPETITION_CODES])
    .orderBy("name")
    .execute();
}

export async function listTeams(leagueCode?: string) {
  let query = db
    .selectFrom("teams")
    .innerJoin("team_leagues", "team_leagues.team_id", "teams.id")
    .innerJoin("leagues", "leagues.id", "team_leagues.league_id")
    .where("leagues.code", "in", [...SUPPORTED_COMPETITION_CODES])
    .select([
      "teams.id as id",
      "teams.name as name",
      "teams.short_name as short_name",
      "teams.tla as tla",
      "teams.crest_url as crest_url",
      "leagues.id as league_id",
      "leagues.name as league_name",
      "leagues.code as league_code",
      "team_leagues.season as season",
    ]);

  if (leagueCode) {
    query = query.where("leagues.code", "=", leagueCode);
  }

  const rows = await query
    .orderBy("teams.name")
    .orderBy("leagues.name")
    .execute();
  const teams = new Map<
    number,
    {
      id: number;
      name: string;
      short_name: string | null;
      tla: string | null;
      crest_url: string | null;
      leagues: Array<{
        id: number;
        name: string;
        code: string;
        season: number;
      }>;
    }
  >();

  for (const row of rows) {
    let team = teams.get(row.id);
    if (!team) {
      team = {
        id: row.id,
        name: row.name,
        short_name: row.short_name,
        tla: row.tla,
        crest_url: row.crest_url,
        leagues: [],
      };
      teams.set(row.id, team);
    }
    team.leagues.push({
      id: row.league_id,
      name: row.league_name,
      code: row.league_code,
      season: row.season,
    });
  }

  return [...teams.values()];
}
