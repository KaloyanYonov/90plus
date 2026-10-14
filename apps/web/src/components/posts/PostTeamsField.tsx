import { useState } from "react";
import TeamListItem from "../TeamListItem";
import TextField from "../TextField";
import { useTeams } from "../../hooks/useTeams";
import { POST_MAX_TEAM_TAGS } from "../../services/posts";
import type { Team } from "../../services/teams";
import { filterTeams } from "../../utils/teams";

interface PostTeamsFieldProps {
  selected: Team[];
  onChange: (teams: Team[]) => void;
}

function PostTeamsField({ selected, onChange }: PostTeamsFieldProps) {
  const { teams, isLoading, error, reload } = useTeams();
  const [search, setSearch] = useState("");
  const [isDismissed, setIsDismissed] = useState(false);

  const isFull = selected.length >= POST_MAX_TEAM_TAGS;
  const suggestions = filterTeams(teams, search).filter(
    (team) => !selected.some((picked) => picked.id === team.id),
  );
  const isOpen = search.trim().length > 0 && !isDismissed && !isFull;

  function tagTeam(team: Team) {
    onChange([...selected, team]);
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
          label="Tag teams"
          type="text"
          role="combobox"
          autoComplete="off"
          disabled={isFull}
          aria-expanded={isOpen}
          aria-controls="post-team-suggestions"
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
            isFull
              ? `You can tag up to ${POST_MAX_TEAM_TAGS} teams`
              : "Search for a team"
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
                id="post-team-suggestions"
                role="listbox"
                aria-label="Team suggestions"
                className="divide-y divide-slate-200"
              >
                {suggestions.map((team) => (
                  <TeamListItem
                    key={team.id}
                    team={team}
                    isSelected={false}
                    onSelect={() => tagTeam(team)}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {selected.length > 0 && (
        <ul aria-label="Tagged teams" className="flex flex-wrap gap-2">
          {selected.map((team) => (
            <li
              key={team.id}
              className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 py-1 pr-1 pl-3 text-sm"
            >
              <span className="font-medium">{team.shortName ?? team.name}</span>
              <button
                type="button"
                aria-label={`Remove ${team.name}`}
                onClick={() =>
                  onChange(selected.filter((picked) => picked.id !== team.id))
                }
                className="grid size-6 place-items-center rounded-full hover:bg-emerald-100"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default PostTeamsField;
