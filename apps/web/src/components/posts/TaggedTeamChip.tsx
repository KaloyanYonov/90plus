import type { Team } from "../../services/teams";

interface TaggedTeamChipProps {
  team: Team;
  onRemove: () => void;
}

function TaggedTeamChip({ team, onRemove }: TaggedTeamChipProps) {
  return (
    <li className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 py-1 pr-1 pl-3 text-sm">
      <span className="font-medium">{team.shortName ?? team.name}</span>
      <button
        type="button"
        aria-label={`Remove ${team.name}`}
        onClick={onRemove}
        className="grid size-6 place-items-center rounded-full hover:bg-emerald-100"
      >
        ×
      </button>
    </li>
  );
}

export default TaggedTeamChip;
