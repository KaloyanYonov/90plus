import { useEffect, useState } from "react";
import { Link } from "react-router";
import TeamFilters from "../components/TeamFilters";
import TeamListItem from "../components/TeamListItem";
import {
  fetchTeamsCatalog,
  type CatalogTeam,
  type TeamCatalogLeague,
} from "../services/teams";

function TeamsPage() {
  const [leagues, setLeagues] = useState<TeamCatalogLeague[]>([]);
  const [teams, setTeams] = useState<CatalogTeam[]>([]);
  const [search, setSearch] = useState("");
  const [leagueCode, setLeagueCode] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;

    async function loadCatalog() {
      setIsLoading(true);
      setError("");
      try {
        const { leagues: loadedLeagues, teams: loadedTeams } =
          await fetchTeamsCatalog();
        if (isCurrent) {
          setLeagues(loadedLeagues);
          setTeams(loadedTeams);
        }
      } catch {
        if (isCurrent) {
          setError(
            "Could not load the teams catalog. Check that the backend is running.",
          );
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }

    void loadCatalog();
    return () => {
      isCurrent = false;
    };
  }, [reloadVersion]);

  const normalizedSearch = search.trim().toLowerCase();
  const visibleTeams = teams.filter((team) => {
    const matchesLeague =
      !leagueCode || team.leagues.some((league) => league.code === leagueCode);
    const searchableText = `${team.name} ${team.shortName ?? ""} ${team.tla ?? ""}`;
    return (
      matchesLeague && searchableText.toLowerCase().includes(normalizedSearch)
    );
  });

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <Link to="/dashboard">Dashboard</Link>

      <section className="mx-auto max-w-5xl px-5 py-8">
        <TeamFilters
          leagues={leagues}
          search={search}
          leagueCode={leagueCode}
          onSearchChange={setSearch}
          onLeagueChange={setLeagueCode}
        />

        <div className="mt-7 border-y border-slate-200">
          {isLoading ? (
            <p role="status" className="py-8 text-sm text-slate-600">
              Loading teams...
            </p>
          ) : error ? (
            <div className="flex flex-wrap items-center justify-between gap-4 py-8">
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
              <button
                type="button"
                onClick={() => setReloadVersion((version) => version + 1)}
                className="rounded border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-100"
              >
                Retry
              </button>
            </div>
          ) : visibleTeams.length === 0 ? (
            <p className="py-8 text-sm text-slate-600">
              {teams.length === 0
                ? "No teams are available yet."
                : "No teams match those filters."}
            </p>
          ) : (
            <ul aria-label="Teams" className="divide-y divide-slate-200">
              {visibleTeams.map((team) => (
                <TeamListItem key={team.id} team={team} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}

export default TeamsPage;
