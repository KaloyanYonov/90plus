import { useState } from "react";
import TeamCrest from "../TeamCrest";
import TeamSuggestions from "../TeamSuggestions";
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
          <TeamSuggestions
            id="favorite-team-suggestions"
            suggestions={suggestions}
            search={search}
            isLoading={isLoading}
            error={error}
            selectedId={selected?.id}
            onSelect={pickTeam}
            onRetry={reload}
          />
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
