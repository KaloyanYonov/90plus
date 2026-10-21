import { useState } from "react";
import TeamSuggestions from "../TeamSuggestions";
import TextField from "../TextField";
import { useTeams } from "../../hooks/useTeams";
import { POST_MAX_TEAM_TAGS } from "../../services/posts";
import type { Team } from "../../services/teams";
import { filterTeams } from "../../utils/teams";
import TaggedTeamChip from "./TaggedTeamChip";

interface PostTeamsFieldProps {
  selected: Team[];
  onChange: (teams: Team[]) => void;
  isOpen: boolean;
}

function PostTeamsField({ selected, onChange, isOpen }: PostTeamsFieldProps) {
  const { teams, isLoading, error, reload } = useTeams();
  const [search, setSearch] = useState("");
  const [isDismissed, setIsDismissed] = useState(false);

  const isFull = selected.length >= POST_MAX_TEAM_TAGS;
  const suggestions = filterTeams(teams, search).filter(
    (team) => !selected.some((picked) => picked.id === team.id),
  );
  const areSuggestionsOpen =
    search.trim().length > 0 && !isDismissed && !isFull;

  function tagTeam(team: Team) {
    onChange([...selected, team]);
    setSearch("");
  }

  if (!isOpen && selected.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      {isOpen && (
        <div
          className="relative"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setIsDismissed(true);
            }
          }}
        >
          <TextField
            hideLabel
            autoFocus
            label="Tag teams"
            type="text"
            role="combobox"
            autoComplete="off"
            disabled={isFull}
            aria-expanded={areSuggestionsOpen}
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

          {areSuggestionsOpen && (
            <TeamSuggestions
              id="post-team-suggestions"
              suggestions={suggestions}
              search={search}
              isLoading={isLoading}
              error={error}
              onSelect={tagTeam}
              onRetry={reload}
            />
          )}
        </div>
      )}

      {selected.length > 0 && (
        <ul aria-label="Tagged teams" className="flex flex-wrap gap-2">
          {selected.map((team) => (
            <TaggedTeamChip
              key={team.id}
              team={team}
              onRemove={() =>
                onChange(selected.filter((picked) => picked.id !== team.id))
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export default PostTeamsField;
