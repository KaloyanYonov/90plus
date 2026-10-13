import type { Team } from "../services/teams";

export function filterTeams(
  teams: Team[],
  search: string,
  leagueCode: string,
): Team[] {
  const normalizedSearch = search.trim().toLowerCase();
  return teams.filter((team) => {
    const matchesLeague =
      !leagueCode || team.leagues.some((league) => league.code === leagueCode);
    const searchableText = [
      team.name,
      team.shortName ?? "",
      team.tla ?? "",
      ...team.leagues.map((league) => league.name),
    ].join(" ");
    return (
      matchesLeague && searchableText.toLowerCase().includes(normalizedSearch)
    );
  });
}
