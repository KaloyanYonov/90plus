import { useState } from "react";
import TeamFilters from "../TeamFilters";
import TeamListItem from "../TeamListItem";
import { useTeams } from "../../hooks/useTeams";
import type { ProfileTeam } from "../../services/users";
import { filterTeams } from "../../utils/teams";

interface FavoriteTeamFieldProps {
  selected: ProfileTeam | null;
  onSelect: (team: ProfileTeam | null) => void;
}

function FavoriteTeamField({ selected, onSelect }: FavoriteTeamFieldProps) {
  const { teams, leagues, isLoading, error, reload } = useTeams();
  const [search, setSearch] = useState("");
  const [leagueCode, setLeagueCode] = useState("");

  const visibleTeams = filterTeams(teams, search, leagueCode);

  return (
    <section
      aria-labelledby="favorite-team-heading"
      className="flex flex-col gap-3"
    >
      <h2 id="favorite-team-heading" className="text-sm font-medium">
        Favorite team
      </h2>

      <p className="text-sm text-slate-600">
        {selected ? `Selected: ${selected.name}` : "No team selected yet."}
      </p>

      <TeamFilters
        leagues={leagues}
        search={search}
        leagueCode={leagueCode}
        onSearchChange={setSearch}
        onLeagueChange={setLeagueCode}
      />

      <div className="max-h-80 overflow-y-auto border-y border-slate-200">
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
              onClick={reload}
              className="rounded border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-100"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <ul aria-label="Team results" className="divide-y divide-slate-200">
              <li>
                <button
                  type="button"
                  onClick={() => onSelect(null)}
                  aria-pressed={!selected}
                  className={`flex w-full items-center gap-4 px-2 py-4 text-left ${
                    selected ? "hover:bg-slate-100" : "bg-emerald-50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-12 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-500"
                  >
                    —
                  </span>
                  <span className="font-semibold">No favorite team</span>
                </button>
              </li>
              {visibleTeams.map((team) => (
                <TeamListItem
                  key={team.id}
                  team={team}
                  isSelected={team.id === selected?.id}
                  onSelect={() => onSelect(team)}
                />
              ))}
            </ul>
            {visibleTeams.length === 0 && (
              <p className="px-2 py-8 text-sm text-slate-600">
                {teams.length === 0
                  ? "No teams are available yet."
                  : "No teams match those filters."}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default FavoriteTeamField;
