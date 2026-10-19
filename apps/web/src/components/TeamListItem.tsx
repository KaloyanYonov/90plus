import TeamCrest from "./TeamCrest";

export interface TeamListItemTeam {
  id: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
  leagues: { name: string; code: string }[];
}

interface TeamListItemProps {
  team: TeamListItemTeam;
  isSelected: boolean;
  onSelect: () => void;
}

function TeamListItem({ team, isSelected, onSelect }: TeamListItemProps) {
  return (
    <li role="none">
      <button
        type="button"
        role="option"
        aria-selected={isSelected}
        onClick={onSelect}
        className={`flex w-full items-center gap-4 px-3 py-3 text-left ${
          isSelected ? "bg-pitch-600/25" : "hover:bg-midnight-soft"
        }`}
      >
        <TeamCrest team={team} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{team.name}</h2>
          <p className="mt-1 truncate text-sm text-ink-soft">
            {team.leagues.map((league) => league.name).join(" · ")}
          </p>
        </div>
        {team.tla && (
          <span className="text-xs font-semibold tracking-wide text-ink-soft">
            {team.tla}
          </span>
        )}
      </button>
    </li>
  );
}

export default TeamListItem;
