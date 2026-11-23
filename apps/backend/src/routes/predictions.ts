import Router from "@koa/router";
import type { Context } from "koa";
import { requireAuth } from "../middleware/requireAuth.js";
import { WEEKLY_PREDICTION_LIMIT } from "../constants/predictions.js";
import { idParamSchema } from "../schemas/params.js";
import { predictionSchema } from "../schemas/predictionSchemas.js";
import {
  deleteOpenPrediction,
  findKalosBalance,
  findPredictionKickoff,
  findPredictionsForMatches,
  findUserPrediction,
  listKickoffsBetween,
  listUserPredictions,
  savePrediction,
  type PredictionRow,
} from "../repositories/predictions.js";
import { findTeamsByExternalIds } from "../repositories/teams.js";
import { fetchOpenFixtures, type Fixture } from "../services/fixtures.js";
import { settleDuePredictions } from "../services/predictionSettlement.js";
import { weekEnd, weekKey, weekStart } from "../utils/weeks.js";

export const predictionsRouter = new Router();

const PROVIDER_ERROR = "Could not load fixtures. Please try again later.";
const CLOSED_ERROR = "This match is no longer open for predictions";
const HISTORY_LIMIT = 50;

function toPrediction(row: PredictionRow) {
  return {
    matchId: row.match_id,
    competition: {
      code: row.competition_code,
      name: row.competition_name ?? row.competition_code,
    },
    kickoffAt: row.kickoff_at.toISOString(),
    homeTeam: {
      id: row.home_id,
      externalId: row.home_external_id,
      name: row.home_name,
      shortName: row.home_short_name,
      tla: row.home_tla,
      crestUrl: row.home_crest_url,
    },
    awayTeam: {
      id: row.away_id,
      externalId: row.away_external_id,
      name: row.away_name,
      shortName: row.away_short_name,
      tla: row.away_tla,
      crestUrl: row.away_crest_url,
    },
    predicted: { home: row.predicted_home, away: row.predicted_away },
    result:
      row.actual_home === null || row.actual_away === null
        ? null
        : { home: row.actual_home, away: row.actual_away },
    points: row.points,
    status:
      row.settled_at === null
        ? "pending"
        : row.actual_home === null
          ? "void"
          : "settled",
  };
}

async function loadOpenFixtures(ctx: Context) {
  try {
    return await fetchOpenFixtures();
  } catch (error) {
    ctx.app.emit("error", error, ctx);
    ctx.status = 503;
    ctx.body = { error: PROVIDER_ERROR };
    return null;
  }
}

function parseMatchId(ctx: Context) {
  const matchId = idParamSchema.safeParse(ctx.params.matchId);
  if (matchId.success) return matchId.data;
  ctx.status = 404;
  ctx.body = { error: "Match not found" };
  return null;
}

async function weeklyUsage(userId: number, fixtures: Fixture[]) {
  const keys = [
    ...new Set(fixtures.map((fixture) => weekKey(new Date(fixture.utcDate)))),
  ].sort();
  const usage = new Map(keys.map((key) => [key, 0]));
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (first && last) {
    const kickoffs = await listKickoffsBetween(
      userId,
      new Date(first),
      weekEnd(new Date(last)),
    );
    for (const { kickoff_at } of kickoffs) {
      const key = weekKey(kickoff_at);
      const used = usage.get(key);
      if (used !== undefined) usage.set(key, used + 1);
    }
  }
  return keys.map((start) => ({ start, used: usage.get(start) ?? 0 }));
}

predictionsRouter.get("/predictions/fixtures", requireAuth, async (ctx) => {
  const fixtures = await loadOpenFixtures(ctx);
  if (!fixtures) return;

  const userId: number = ctx.state.userId;
  const predictions = new Map(
    (
      await findPredictionsForMatches(
        userId,
        fixtures.map((fixture) => fixture.id),
      )
    ).map((row) => [row.match_id, row]),
  );

  ctx.body = {
    weeklyLimit: WEEKLY_PREDICTION_LIMIT,
    weeks: await weeklyUsage(userId, fixtures),
    fixtures: fixtures.map((fixture) => {
      const prediction = predictions.get(fixture.id);
      return {
        ...fixture,
        weekStart: weekKey(new Date(fixture.utcDate)),
        prediction: prediction
          ? { home: prediction.predicted_home, away: prediction.predicted_away }
          : null,
      };
    }),
  };
});

predictionsRouter.get("/me/predictions", requireAuth, async (ctx) => {
  try {
    await settleDuePredictions();
  } catch (error) {
    ctx.app.emit("error", error, ctx);
  }

  const userId: number = ctx.state.userId;
  const [kalos, predictions] = await Promise.all([
    findKalosBalance(userId),
    listUserPredictions(userId, HISTORY_LIMIT),
  ]);
  ctx.body = { kalos, predictions: predictions.map(toPrediction) };
});

predictionsRouter.put("/predictions/:matchId", requireAuth, async (ctx) => {
  const matchId = parseMatchId(ctx);
  if (matchId === null) return;

  const parsed = predictionSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const fixtures = await loadOpenFixtures(ctx);
  if (!fixtures) return;
  const fixture = fixtures.find((candidate) => candidate.id === matchId);
  if (!fixture) {
    ctx.status = 409;
    ctx.body = { error: CLOSED_ERROR };
    return;
  }

  const teams = new Map(
    (
      await findTeamsByExternalIds([
        fixture.homeTeam.externalId,
        fixture.awayTeam.externalId,
      ])
    ).map((team) => [team.external_id, team.id]),
  );
  const homeTeamId = teams.get(fixture.homeTeam.externalId);
  const awayTeamId = teams.get(fixture.awayTeam.externalId);
  if (homeTeamId === undefined || awayTeamId === undefined) {
    ctx.status = 409;
    ctx.body = { error: "This match is not available for predictions" };
    return;
  }

  const userId: number = ctx.state.userId;
  const kickoff = new Date(fixture.utcDate);
  const outcome = await savePrediction(
    {
      user_id: userId,
      match_id: matchId,
      competition_code: fixture.competition.code,
      home_team_id: homeTeamId,
      away_team_id: awayTeamId,
      kickoff_at: kickoff,
      predicted_home: parsed.data.home,
      predicted_away: parsed.data.away,
    },
    {
      from: weekStart(kickoff),
      to: weekEnd(kickoff),
      limit: WEEKLY_PREDICTION_LIMIT,
    },
  );
  if (outcome === "limit" || outcome === "closed") {
    ctx.status = 409;
    ctx.body = {
      error:
        outcome === "limit"
          ? `You can predict up to ${WEEKLY_PREDICTION_LIMIT} matches per week`
          : CLOSED_ERROR,
    };
    return;
  }

  const prediction = await findUserPrediction(userId, matchId);
  if (!prediction) throw new Error("Saved prediction could not be loaded");
  ctx.status = outcome === "created" ? 201 : 200;
  ctx.body = { prediction: toPrediction(prediction) };
});

predictionsRouter.delete("/predictions/:matchId", requireAuth, async (ctx) => {
  const matchId = parseMatchId(ctx);
  if (matchId === null) return;

  const userId: number = ctx.state.userId;
  const existing = await findPredictionKickoff(userId, matchId);
  if (!existing) {
    ctx.status = 404;
    ctx.body = { error: "Prediction not found" };
    return;
  }

  if (!(await deleteOpenPrediction(userId, matchId, new Date()))) {
    ctx.status = 409;
    ctx.body = { error: CLOSED_ERROR };
    return;
  }
  ctx.status = 204;
});
