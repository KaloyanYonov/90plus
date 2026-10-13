export interface TeamFilterLeague {
  id: number;
  name: string;
  code: string;
}

interface TeamFiltersProps {
  leagues: TeamFilterLeague[];
  search: string;
  leagueCode: string;
  onSearchChange: (value: string) => void;
  onLeagueChange: (value: string) => void;
}

function TeamFilters({
  leagues,
  search,
  leagueCode,
  onSearchChange,
  onLeagueChange,
}: TeamFiltersProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_16rem]">
      <label className="flex flex-col gap-2 text-sm font-medium">
        Search teams
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
          placeholder="Team, short code or league"
          className="h-11 rounded border border-slate-300 bg-white px-3 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
        />
      </label>
      <label className="flex flex-col gap-2 text-sm font-medium">
        League
        <select
          value={leagueCode}
          onChange={(event) => onLeagueChange(event.target.value)}
          className="h-11 rounded border border-slate-300 bg-white px-3 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
        >
          <option value="">All leagues</option>
          {leagues.map((league) => (
            <option key={league.id} value={league.code}>
              {league.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export default TeamFilters;
