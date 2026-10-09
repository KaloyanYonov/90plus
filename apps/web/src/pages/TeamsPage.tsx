import { useEffect, useState } from "react";
import { Link } from "react-router";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

interface League {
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

interface Team {
  id: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
  leagues: TeamLeague[];
}

function TeamsPage() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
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
        if (isCurrent) {
          setLeagues(leaguesBody.leagues);
          setTeams(teamsBody.teams);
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
        <div className="grid gap-4 sm:grid-cols-[1fr_16rem]">
          <label className="flex flex-col gap-2 text-sm font-medium">
            Search teams
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Team name or short code"
              className="h-11 rounded border border-slate-300 bg-white px-3 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            League
            <select
              value={leagueCode}
              onChange={(event) => setLeagueCode(event.target.value)}
              className="h-11 rounded border border-slate-300 bg-white px-3 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
            >
              <option value="">All leagues</option>
              {leagues.map((league) => (
                <option key={league.id} value={league.code}>
                  {league.name}
                </option>
              ))}
            </select>
          </label>
        </div>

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
                <li key={team.id} className="flex items-center gap-4 py-4">
                  <div className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-900">
                    {team.crestUrl ? (
                      <img
                        src={team.crestUrl}
                        alt={`${team.name} crest`}
                        loading="lazy"
                        className="size-9 object-contain"
                      />
                    ) : (
                      (team.tla ??
                      team.shortName?.slice(0, 3).toUpperCase() ??
                      "FC")
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold">{team.name}</h2>
                    <p className="mt-1 truncate text-sm text-slate-600">
                      {team.leagues.map((league) => league.name).join(" · ")}
                    </p>
                  </div>
                  {team.tla && (
                    <span className="text-xs font-semibold tracking-wide text-slate-500">
                      {team.tla}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}

export default TeamsPage;
