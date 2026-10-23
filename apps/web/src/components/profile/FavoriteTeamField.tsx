import { useId, useState } from "react";
import Button from "../Button";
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
  const suggestionsId = useId();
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
          aria-controls={suggestionsId}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setIsDismissed(false);
          }}
          onFocus={() => setIsDismissed(false)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
            if (event.key === "Escape" && isOpen) {
              event.preventDefault();
              event.stopPropagation();
              setIsDismissed(true);
            }
          }}
          placeholder={
            selected ? "Search for a different team" : "Search for a team"
          }
        />

        {isOpen && (
          <TeamSuggestions
            id={suggestionsId}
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
        className={`flex items-center gap-3 rounded-xl border p-3 ${
          selected
            ? "border-brand-500/50 bg-brand-500/10"
            : "border-line bg-midnight"
        }`}
      >
        {selected ? (
          <>
            <TeamCrest team={selected} />
            <span className="min-w-0 flex-1 truncate font-semibold">
              {selected.name}
            </span>
            <Button size="md" onClick={() => onSelect(null)}>
              Remove
            </Button>
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-midnight-soft text-xs font-bold text-ink-faint"
            >
              —
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-ink-soft">
              No team selected yet.
            </span>
          </>
        )}
      </div>
    </section>
  );
}

export default FavoriteTeamField;
