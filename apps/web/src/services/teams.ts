const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export interface TeamCatalogLeague {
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

export interface CatalogTeam {
  id: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
  leagues: TeamLeague[];
}

interface TeamsCatalog {
  leagues: TeamCatalogLeague[];
  teams: CatalogTeam[];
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