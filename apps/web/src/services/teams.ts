const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export interface MatchTeam {
  externalId: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
}

export interface TeamMatch {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  competition: { name: string; code: string; emblem?: string | null };
  homeTeam: MatchTeam;
  awayTeam: MatchTeam;
  score: { home: number | null; away: number | null };
}

export interface MyTeam {
  team: (MatchTeam & { id: number }) | null;
  nextFixture: TeamMatch | null;
  results: TeamMatch[];
}

export async function fetchMyTeam(): Promise<MyTeam> {
  const response = await fetch(`${API_URL}/me/team`, {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(
      "Could not load your team's matches. Please try again later.",
    );
  }
  return await response.json();
}

export interface League {
  id: number;
  name: string;
  code: string;
  country: string | null;
  crestUrl: string | null;
}

interface TeamLeague {
  id: number;
  name: string;
  code: string;
  season: number;
}

export interface Team {
  id: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
  leagues: TeamLeague[];
}

interface TeamsCatalog {
  leagues: League[];
  teams: Team[];
}

export async function fetchTeamsCatalog(): Promise<TeamsCatalog> {
  const [leaguesResponse, teamsResponse] = await Promise.all([
    fetch(`${API_URL}/leagues`),
    fetch(`${API_URL}/teams`),
  ]);
  if (!leaguesResponse.ok || !teamsResponse.ok) {
    throw new Error("Could not load the teams catalog");
  }

  const [leaguesBody, teamsBody] = await Promise.all([
    leaguesResponse.json(),
    teamsResponse.json(),
  ]);
  return { leagues: leaguesBody.leagues, teams: teamsBody.teams };
}
