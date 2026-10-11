import { useState } from "react";
import TeamFilters from "../TeamFilters";
import { DEFAULT_LEAGUE_CODE, POPULAR_TEAM_TLAS } from "../../constants/teams";
import type { League, Team } from "../../services/teams";

interface FavoriteTeamStepProps {
  teams: Team[];
  leagues: League[];
  selectedTeamId: string;
  isSaving: boolean;
  onSelect: (teamId: string) => void;
  onBack: () => void;
}

function TeamCrest({ team, label }: { team: Team; label: string }) {
  if (!team.crestUrl) return null;
  return (
    <img
      src={team.crestUrl}
      alt={`${label} crest`}
      width="32"
      height="32"
      loading="lazy"
    />
  );
}

function FavoriteTeamStep({
  teams,
  leagues,
  selectedTeamId,
  isSaving,
  onSelect,
  onBack,
}: FavoriteTeamStepProps) {
  const [search, setSearch] = useState("");
  const [leagueCode, setLeagueCode] = useState(DEFAULT_LEAGUE_CODE);

  const normalizedSearch = search.trim().toLowerCase();
  const visibleTeams = teams.filter((team) => {
    const searchableText = `${team.name} ${team.shortName ?? ""} ${team.tla ?? ""}`;
    const matchesLeague =
      !leagueCode || team.leagues.some((league) => league.code === leagueCode);
    return (
      matchesLeague && searchableText.toLowerCase().includes(normalizedSearch)
    );
  });
  const popularTeams = POPULAR_TEAM_TLAS.flatMap(
    (tla) => teams.find((team) => team.tla === tla) ?? [],
  );
  const selectedTeam = teams.find((team) => team.id === Number(selectedTeamId));

  return (
    <section aria-label="Favourite team" className="grid gap-4">
      <h2>Popular choices</h2>
      <div className="flex flex-wrap gap-2">
        {popularTeams.map((team) => {
          const label = team.shortName ?? team.name;
          return (
            <button
              key={team.id}
              type="button"
              aria-label={`Choose ${label}`}
              aria-pressed={selectedTeamId === String(team.id)}
              onClick={() => onSelect(String(team.id))}
              className="flex items-center gap-2 rounded border px-3 py-2"
            >
              <TeamCrest team={team} label={label} />
              {label}
            </button>
          );
        })}
      </div>

      <TeamFilters
        leagues={leagues}
        search={search}
        leagueCode={leagueCode}
        onSearchChange={setSearch}
        onLeagueChange={setLeagueCode}
      />

      <h2>All teams</h2>
      {visibleTeams.length === 0 ? (
        <p>No teams match your filters.</p>
      ) : (
        <ul className="grid gap-2">
          {visibleTeams.map((team) => (
            <li key={team.id}>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="favoriteTeamId"
                  value={team.id}
                  aria-label={team.name}
                  checked={selectedTeamId === String(team.id)}
                  onChange={(event) => onSelect(event.target.value)}
                />
                <TeamCrest team={team} label={team.name} />
                {team.name}
              </label>
            </li>
          ))}
        </ul>
      )}

      {selectedTeam && <p>Selected team: {selectedTeam.name}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onBack}>
          Back
        </button>
        <button type="submit" disabled={isSaving || !selectedTeamId}>
          {isSaving ? "Saving..." : "Set up profile"}
        </button>
      </div>
    </section>
  );
}

export default FavoriteTeamStep;
