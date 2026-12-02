import Router from "@koa/router";
import type { Context } from "koa";
import { requireAuth } from "../middleware/requireAuth.js";
import { WEEKLY_PREDICTION_LIMIT } from "../constants/predictions.js";
import { idParamSchema } from "../schemas/params.js";
import {
  historyQuerySchema,
  predictionSchema,
} from "../schemas/predictionSchemas.js";
import {
  deleteOpenPrediction,
  findKalosBalance,
  findPredictionKickoff,
  findPredictionsForMatches,
  findUserPrediction,
  listActivePredictions,
  listKickoffsBetween,
  listSettledPredictions,
  savePrediction,
  type PredictionRow,
} from "../repositories/predictions.js";
import { findTeamsByExternalIds } from "../repositories/teams.js";
import { encodeCursor } from "../schemas/cursor.js";
import { fetchOpenFixtures } from "../services/fixtures.js";
import { settleDuePredictions } from "../services/predictionSettlement.js";
import { weekEnd, weekKey, weekStart } from "../utils/weeks.js";

export const predictionsRouter = new Router();

const PROVIDER_ERROR = "Could not load fixtures. Please try again later.";
const CLOSED_ERROR = "This match is no longer open for predictions";
const ACTIVE_LIMIT = 50;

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

predictionsRouter.get("/predictions/fixtures", requireAuth, async (ctx) => {
  const open = await loadOpenFixtures(ctx);
  if (!open) return;

  const first = open[0];
  if (!first) {
    ctx.body = {
      weeklyLimit: WEEKLY_PREDICTION_LIMIT,
      week: null,
      fixtures: [],
    };
    return;
  }

  const userId: number = ctx.state.userId;
  const kickoff = new Date(first.utcDate);
  const start = weekKey(kickoff);
  const fixtures = open.filter(
    (fixture) => weekKey(new Date(fixture.utcDate)) === start,
  );
  const [rows, kickoffs] = await Promise.all([
    findPredictionsForMatches(
      userId,
      fixtures.map((fixture) => fixture.id),
    ),
    listKickoffsBetween(userId, weekStart(kickoff), weekEnd(kickoff)),
  ]);
  const predictions = new Map(rows.map((row) => [row.match_id, row]));

  ctx.body = {
    weeklyLimit: WEEKLY_PREDICTION_LIMIT,
    week: { start, used: kickoffs.length },
    fixtures: fixtures.map((fixture) => {
      const prediction = predictions.get(fixture.id);
      return {
        ...fixture,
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
    listActivePredictions(userId, ACTIVE_LIMIT),
  ]);
  ctx.body = { kalos, predictions: predictions.map(toPrediction) };
});

predictionsRouter.get("/me/predictions/history", requireAuth, async (ctx) => {
  const parsed = historyQuerySchema.safeParse(ctx.query);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const page = await listSettledPredictions(ctx.state.userId, parsed.data);
  const last = page.predictions.at(-1);
  ctx.body = {
    predictions: page.predictions.map(toPrediction),
    nextCursor:
      page.hasMore && last
        ? encodeCursor({ created_at: last.kickoff_at, id: last.match_id })
        : null,
  };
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
