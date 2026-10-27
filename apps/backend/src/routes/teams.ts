import Router from "@koa/router";
import {
  findFavoriteTeam,
  listLeagues,
  listTeams,
} from "../repositories/teams.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { fetchTeamMatches } from "../services/teamMatches.js";

export const teamsRouter = new Router();

teamsRouter.get("/me/team", requireAuth, async (ctx) => {
  const team = await findFavoriteTeam(ctx.state.userId);
  if (!team) {
    ctx.body = { team: null, nextFixture: null, results: [] };
    return;
  }

  try {
    const matches = await fetchTeamMatches(team.external_id);
    ctx.body = {
      team: {
        id: team.id,
        externalId: team.external_id,
        name: team.name,
        shortName: team.short_name,
        tla: team.tla,
        crestUrl: team.crest_url,
      },
      ...matches,
    };
  } catch (error) {
    ctx.app.emit("error", error, ctx);
    ctx.status = 503;
    ctx.body = {
      error: "Could not load your team's matches. Please try again later.",
    };
  }
});

teamsRouter.get("/leagues", async (ctx) => {
  const leagues = await listLeagues();
  ctx.body = {
    leagues: leagues.map((league) => ({
      id: league.id,
      name: league.name,
      code: league.code,
      country: league.country,
      crestUrl: league.crest_url,
    })),
  };
});

teamsRouter.get("/teams", async (ctx) => {
  const leagueCode = ctx.query.league;
  if (Array.isArray(leagueCode)) {
    ctx.status = 400;
    ctx.body = { error: "League must be a single competition code" };
    return;
  }

  const teams = await listTeams(leagueCode);
  ctx.body = {
    teams: teams.map((team) => ({
      id: team.id,
      name: team.name,
      shortName: team.short_name,
      tla: team.tla,
      crestUrl: team.crest_url,
      leagues: team.leagues,
    })),
  };
});
