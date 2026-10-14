import type { Team } from "../services/teams";

export function filterTeams(teams: Team[], search: string): Team[] {
  const query = search.trim().toLowerCase();
  if (!query) return [];

  return teams.filter((team) =>
    [
      team.name,
      team.shortName ?? "",
      team.tla ?? "",
      ...team.leagues.map((league) => league.name),
    ]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
}
