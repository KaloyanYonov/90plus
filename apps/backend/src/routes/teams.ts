import Router from "@koa/router";
import { listLeagues, listTeams } from "../repositories/teams.js";

export const teamsRouter = new Router();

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
