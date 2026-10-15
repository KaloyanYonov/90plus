import LoadingStatus from "./LoadingStatus";
import TeamListItem from "./TeamListItem";
import type { Team } from "../services/teams";

interface TeamSuggestionsProps {
  id: string;
  suggestions: Team[];
  search: string;
  isLoading: boolean;
  error: string | null;
  selectedId?: number | undefined;
  onSelect: (team: Team) => void;
  onRetry: () => void;
}

function TeamSuggestions({
  id,
  suggestions,
  search,
  isLoading,
  error,
  selectedId,
  onSelect,
  onRetry,
}: TeamSuggestionsProps) {
  return (
    <div className="absolute inset-x-0 top-full z-10 mt-1 max-h-80 overflow-y-auto rounded border border-slate-200 bg-white shadow-lg">
      {isLoading ? (
        <LoadingStatus
          message="Loading teams..."
          className="px-3 py-4 text-sm text-slate-600"
        />
      ) : error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4">
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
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
          id={id}
          role="listbox"
          aria-label="Team suggestions"
          className="divide-y divide-slate-200"
        >
          {suggestions.map((team) => (
            <TeamListItem
              key={team.id}
              team={team}
              isSelected={team.id === selectedId}
              onSelect={() => onSelect(team)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

export default TeamSuggestions;
