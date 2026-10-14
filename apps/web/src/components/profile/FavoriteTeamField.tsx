import { useState } from "react";
import TeamCrest from "../TeamCrest";
import TeamListItem from "../TeamListItem";
import TextField from "../TextField";
import { useTeams } from "../../hooks/useTeams";
import type { ProfileTeam } from "../../services/users";
import { filterTeams } from "../../utils/teams";

interface FavoriteTeamFieldProps {
  selected: ProfileTeam | null;
  onSelect: (team: ProfileTeam | null) => void;
}

function FavoriteTeamField({ selected, onSelect }: FavoriteTeamFieldProps) {
  const { teams, isLoading, error, reload } = useTeams();
  const [search, setSearch] = useState("");
  const [isDismissed, setIsDismissed] = useState(false);

  const suggestions = filterTeams(teams, search);
  const isOpen = search.trim().length > 0 && !isDismissed;

  function pickTeam(team: ProfileTeam) {
    onSelect(team);
    setSearch("");
  }

  return (
    <section className="flex flex-col gap-3">
      <div
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsDismissed(true);
          }
        }}
      >
        <TextField
          label="Favorite team"
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={isOpen}
          aria-controls="favorite-team-suggestions"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setIsDismissed(false);
          }}
          onFocus={() => setIsDismissed(false)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
            if (event.key === "Escape") setIsDismissed(true);
          }}
          placeholder={
            selected ? "Search for a different team" : "Search for a team"
          }
        />

        {isOpen && (
          <div className="absolute inset-x-0 top-full z-10 mt-1 max-h-80 overflow-y-auto rounded border border-slate-200 bg-white shadow-lg">
            {isLoading ? (
              <p role="status" className="px-3 py-4 text-sm text-slate-600">
                Loading teams...
              </p>
            ) : error ? (
              <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4">
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={reload}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
                >
                  Retry
                </button>
              </div>
            ) : suggestions.length === 0 ? (
              <p className="px-3 py-4 text-sm text-slate-600">
                No teams match "{search.trim()}".
              </p>
            ) : (
              <ul
                id="favorite-team-suggestions"
                role="listbox"
                aria-label="Team suggestions"
                className="divide-y divide-slate-200"
              >
                {suggestions.map((team) => (
                  <TeamListItem
                    key={team.id}
                    team={team}
                    isSelected={team.id === selected?.id}
                    onSelect={() => pickTeam(team)}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div
        className={`flex items-center gap-3 rounded border p-3 ${
          selected
            ? "border-emerald-200 bg-emerald-50"
            : "border-slate-200 bg-slate-50"
        }`}
      >
        {selected ? (
          <>
            <TeamCrest team={selected} />
            <span className="min-w-0 flex-1 truncate font-semibold">
              {selected.name}
            </span>
            <button
              type="button"
              onClick={() => onSelect(null)}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
            >
              Remove
            </button>
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-400"
            >
              —
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-slate-600">
              No team selected yet.
            </span>
          </>
        )}
      </div>
    </section>
  );
}

export default FavoriteTeamField;
