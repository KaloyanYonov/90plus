export interface TeamCrestTeam {
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
}

function TeamCrest({ team }: { team: TeamCrestTeam }) {
  return (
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
  );
}

export default TeamCrest;
