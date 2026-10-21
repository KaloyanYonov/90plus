export interface TeamCrestTeam {
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
}

interface TeamCrestProps {
  team: TeamCrestTeam;
  size?: "sm" | "lg" | "xl";
}

const SIZES = {
  sm: { box: "size-6 rounded-full text-[9px]", image: "size-5" },
  lg: { box: "size-12 rounded-full text-xs", image: "size-9" },
  xl: { box: "size-16 rounded-2xl text-sm", image: "size-11" },
};

function TeamCrest({ team, size = "lg" }: TeamCrestProps) {
  return (
    <div
      className={`${SIZES[size].box} grid shrink-0 place-items-center bg-midnight-soft font-bold text-brand-300`}
    >
      {team.crestUrl ? (
        <img
          src={team.crestUrl}
          alt={`${team.name} crest`}
          loading="lazy"
          className={`${SIZES[size].image} object-contain`}
        />
      ) : (
        (team.tla ?? team.shortName?.slice(0, 3).toUpperCase() ?? "FC")
      )}
    </div>
  );
}

export default TeamCrest;
