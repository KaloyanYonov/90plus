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
  isSelected?: boolean;
  onSelect?: (teamId: number) => void;
}

function TeamListItem({ team, isSelected, onSelect }: TeamListItemProps) {
  const row = (
    <>
      <div className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-900">
        {team.crestUrl ? (
          <img
            src={team.crestUrl}
            alt={`${team.name} crest`}
            loading="lazy"
            className="size-9 object-contain"
          />
        ) : (
          (team.tla ?? team.shortName?.slice(0, 3).toUpperCase() ?? "FC")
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
    </>
  );

  if (!onSelect) {
    return <li className="flex items-center gap-4 py-4">{row}</li>;
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(team.id)}
        aria-pressed={isSelected}
        className={`flex w-full items-center gap-4 px-2 py-4 text-left ${
          isSelected ? "bg-emerald-50" : "hover:bg-slate-100"
        }`}
      >
        {row}
      </button>
    </li>
  );
}

export default TeamListItem;
