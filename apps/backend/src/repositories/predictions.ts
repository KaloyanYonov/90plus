import { sql, type Kysely, type Transaction } from "kysely";
import { db, type Database } from "../db.js";
import {
  CORRECT_RESULT_KALOS,
  EXACT_SCORE_KALOS,
} from "../constants/predictions.js";

export interface PredictionInput {
  user_id: number;
  match_id: number;
  competition_code: string;
  home_team_id: number;
  away_team_id: number;
  kickoff_at: Date;
  predicted_home: number;
  predicted_away: number;
}

function selectPredictions() {
  return db
    .selectFrom("predictions")
    .innerJoin("teams as home", "home.id", "predictions.home_team_id")
    .innerJoin("teams as away", "away.id", "predictions.away_team_id")
    .select((eb) => [
      "predictions.match_id",
      "predictions.competition_code",
      eb
        .selectFrom("leagues")
        .select("leagues.name")
        .whereRef("leagues.code", "=", "predictions.competition_code")
        .limit(1)
        .as("competition_name"),
      "predictions.kickoff_at",
      "predictions.predicted_home",
      "predictions.predicted_away",
      "predictions.actual_home",
      "predictions.actual_away",
      "predictions.points",
      "predictions.settled_at",
      "home.id as home_id",
      "home.external_id as home_external_id",
      "home.name as home_name",
      "home.short_name as home_short_name",
      "home.tla as home_tla",
      "home.crest_url as home_crest_url",
      "away.id as away_id",
      "away.external_id as away_external_id",
      "away.name as away_name",
      "away.short_name as away_short_name",
      "away.tla as away_tla",
      "away.crest_url as away_crest_url",
    ]);
}

export type PredictionRow = NonNullable<
  Awaited<ReturnType<typeof findUserPrediction>>
>;

export function findUserPrediction(userId: number, matchId: number) {
  return selectPredictions()
    .where("predictions.user_id", "=", userId)
    .where("predictions.match_id", "=", matchId)
    .executeTakeFirst();
}

export function listActivePredictions(userId: number, limit: number) {
  return selectPredictions()
    .where("predictions.user_id", "=", userId)
    .where("predictions.settled_at", "is", null)
    .orderBy("predictions.kickoff_at", "asc")
    .orderBy("predictions.match_id", "asc")
    .limit(limit)
    .execute();
}

export async function listSettledPredictions(
  userId: number,
  {
    limit,
    cursor,
  }: { limit: number; cursor?: { createdAt: Date; id: number } | undefined },
) {
  let query = selectPredictions()
    .where("predictions.user_id", "=", userId)
    .where("predictions.settled_at", "is not", null);

  if (cursor) {
    query = query.where((eb) =>
      eb.or([
        eb("predictions.kickoff_at", "<", cursor.createdAt),
        eb.and([
          eb("predictions.kickoff_at", "=", cursor.createdAt),
          eb("predictions.match_id", "<", cursor.id),
        ]),
      ]),
    );
  }

  const rows = await query
    .orderBy("predictions.kickoff_at", "desc")
    .orderBy("predictions.match_id", "desc")
    .limit(limit + 1)
    .execute();

  return { predictions: rows.slice(0, limit), hasMore: rows.length > limit };
}

export function findPredictionsForMatches(userId: number, matchIds: number[]) {
  if (matchIds.length === 0) return Promise.resolve([]);
  return db
    .selectFrom("predictions")
    .select(["match_id", "predicted_home", "predicted_away"])
    .where("user_id", "=", userId)
    .where("match_id", "in", matchIds)
    .execute();
}

export function listKickoffsBetween(userId: number, from: Date, to: Date) {
  return db
    .selectFrom("predictions")
    .select("kickoff_at")
    .where("user_id", "=", userId)
    .where("kickoff_at", ">=", from)
    .where("kickoff_at", "<", to)
    .execute();
}

export async function findKalosBalance(
  userId: number,
  executor: Kysely<Database> | Transaction<Database> = db,
) {
  const row = await executor
    .selectNoFrom(
      sql<string>`(select coalesce(sum(points), 0) from predictions where user_id = ${userId}) - (select coalesce(sum(price), 0) from user_badges where user_id = ${userId})`.as(
        "kalos",
      ),
    )
    .executeTakeFirstOrThrow();
  return Number(row.kalos);
}

export function savePrediction(
  input: PredictionInput,
  week: { from: Date; to: Date; limit: number },
) {
  return db.transaction().execute(async (transaction) => {
    await transaction
      .selectFrom("users")
      .select("id")
      .where("id", "=", input.user_id)
      .forUpdate()
      .executeTakeFirst();

    const updated = await transaction
      .updateTable("predictions")
      .set({
        predicted_home: input.predicted_home,
        predicted_away: input.predicted_away,
        kickoff_at: input.kickoff_at,
        updated_at: new Date(),
      })
      .where("user_id", "=", input.user_id)
      .where("match_id", "=", input.match_id)
      .where("settled_at", "is", null)
      .executeTakeFirst();
    if (updated.numUpdatedRows > 0n) return "updated" as const;

    const { count } = await transaction
      .selectFrom("predictions")
      .select((eb) => eb.fn.countAll<string>().as("count"))
      .where("user_id", "=", input.user_id)
      .where("kickoff_at", ">=", week.from)
      .where("kickoff_at", "<", week.to)
      .executeTakeFirstOrThrow();
    if (Number(count) >= week.limit) return "limit" as const;

    const inserted = await transaction
      .insertInto("predictions")
      .values(input)
      .onConflict((conflict) =>
        conflict.columns(["user_id", "match_id"]).doNothing(),
      )
      .executeTakeFirst();
    return (inserted.numInsertedOrUpdatedRows ?? 0n) > 0n
      ? ("created" as const)
      : ("closed" as const);
  });
}

export function findPredictionKickoff(userId: number, matchId: number) {
  return db
    .selectFrom("predictions")
    .select(["kickoff_at", "settled_at"])
    .where("user_id", "=", userId)
    .where("match_id", "=", matchId)
    .executeTakeFirst();
}

export async function deleteOpenPrediction(
  userId: number,
  matchId: number,
  now: Date,
) {
  const result = await db
    .deleteFrom("predictions")
    .where("user_id", "=", userId)
    .where("match_id", "=", matchId)
    .where("kickoff_at", ">", now)
    .where("settled_at", "is", null)
    .executeTakeFirst();
  return result.numDeletedRows > 0n;
}

export async function findDueMatchIds(kickoffBefore: Date, limit: number) {
  const rows = await db
    .selectFrom("predictions")
    .select("match_id")
    .distinct()
    .where("settled_at", "is", null)
    .where("kickoff_at", "<=", kickoffBefore)
    .limit(limit)
    .execute();
  return rows.map((row) => row.match_id);
}

export function settleMatch(matchId: number, home: number, away: number) {
  return db
    .updateTable("predictions")
    .set({
      actual_home: home,
      actual_away: away,
      points: sql<number>`case
        when predicted_home = ${home}::int and predicted_away = ${away}::int then ${EXACT_SCORE_KALOS}::int
        when sign(predicted_home - predicted_away) = sign(${home}::int - ${away}::int) then ${CORRECT_RESULT_KALOS}::int
        else 0
      end`,
      settled_at: new Date(),
    })
    .where("match_id", "=", matchId)
    .where("settled_at", "is", null)
    .execute();
}

export function voidMatch(matchId: number) {
  return db
    .updateTable("predictions")
    .set({ points: 0, settled_at: new Date() })
    .where("match_id", "=", matchId)
    .where("settled_at", "is", null)
    .execute();
}
