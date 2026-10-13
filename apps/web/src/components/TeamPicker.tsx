import { useState } from "react";
import Modal from "./Modal";
import type { League, Team } from "../services/teams";

const LEAGUE_ORDER = ["PL", "PD", "SA", "BL1", "FL1"];

const POPULAR_TEAMS = [
  { label: "Real Madrid", search: "real madrid" },
  { label: "Barcelona", search: "barcelona" },
  { label: "Manchester United", search: "manchester united" },
  { label: "Liverpool", search: "liverpool" },
  { label: "Bayern Munich", search: "bayern" },
];

interface TeamPickerProps {
  leagues: League[];
  teams: Team[];
  selectedTeamId: number | null;
  onSelect: (teamId: number | null) => void;
  onClose: () => void;
}

function TeamMark({ team }: { team: Team }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-900">
      {team.crestUrl ? (
        <img
          src={team.crestUrl}
          alt=""
          loading="lazy"
          className="size-7 object-contain"
        />
      ) : (
        (team.tla ?? team.shortName?.slice(0, 3).toUpperCase() ?? "FC")
      )}
    </span>
  );
}

function TeamPicker({
  leagues,
  teams,
  selectedTeamId,
  onSelect,
  onClose,
}: TeamPickerProps) {
  const availableLeagues = LEAGUE_ORDER.flatMap((code) => {
    const league = leagues.find((item) => item.code === code);
    return league ? [league] : [];
  });
  const initialLeagueCode =
    availableLeagues.find((league) => league.code === "PL")?.code ??
    availableLeagues[0]?.code ??
    "PL";
  const [leagueCode, setLeagueCode] = useState(initialLeagueCode);
  const [pendingTeamId, setPendingTeamId] = useState(selectedTeamId);
  const activeLeague = availableLeagues.find(
    (league) => league.code === leagueCode,
  );
  const activeLeagueIndex = availableLeagues.findIndex(
    (league) => league.code === leagueCode,
  );
  const leagueTeams = activeLeague
    ? teams.filter((team) =>
        team.leagues.some((league) => league.code === activeLeague.code),
      )
    : [];

  function changeLeague(offset: number) {
    if (availableLeagues.length < 2) return;
    const nextIndex =
      (activeLeagueIndex + offset + availableLeagues.length) %
      availableLeagues.length;
    setLeagueCode(availableLeagues[nextIndex].code);
  }

  const popularTeams = POPULAR_TEAMS.flatMap((popular) => {
    const team = teams.find((candidate) =>
      candidate.name.toLowerCase().includes(popular.search),
    );
    return team ? [{ ...popular, team }] : [];
  });

  return (
    <Modal
      title="Choose your team"
      description="Pick a club from one of the top five leagues."
      widthClassName="max-w-5xl"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={() => setPendingTeamId(null)}
            aria-pressed={pendingTeamId === null}
            className="text-sm text-slate-600 underline underline-offset-2 hover:text-slate-950"
          >
            No favorite team
          </button>
          <button
            type="button"
            onClick={() => {
              onSelect(pendingTeamId);
              onClose();
            }}
            className="rounded bg-black px-4 py-2 text-sm font-medium text-white"
          >
            Done
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {popularTeams.length > 0 && (
          <section aria-labelledby="popular-teams-title">
            <h3
              id="popular-teams-title"
              className="text-sm font-semibold text-slate-700"
            >
              Most popular selections
            </h3>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {popularTeams.map(({ label, team }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  aria-pressed={pendingTeamId === team.id}
                  onClick={() => setPendingTeamId(team.id)}
                  className={`flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border p-2 text-center transition-colors ${
                    pendingTeamId === team.id
                      ? "border-emerald-700 bg-emerald-50 ring-2 ring-emerald-700/30"
                      : "border-slate-200 hover:border-emerald-700 hover:bg-emerald-50/60"
                  }`}
                >
                  <TeamMark team={team} />
                  <span className="line-clamp-2 w-full text-xs leading-tight font-medium">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="league-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3
              id="league-title"
              className="text-sm font-semibold text-slate-700"
            >
              Browse by league
            </h3>
            <label className="sr-only" htmlFor="team-picker-league">
              Choose league
            </label>
            <select
              id="team-picker-league"
              value={leagueCode}
              onChange={(event) => setLeagueCode(event.target.value)}
              className="h-10 min-w-40 rounded border border-slate-300 bg-white px-3 text-sm"
            >
              {availableLeagues.map((league: League) => (
                <option key={league.code} value={league.code}>
                  {league.name}
                </option>
              ))}
            </select>
          </div>
          /* CHEATSHEET : shrink-0 : by default flex shrinks, so have this
          everytime min-w-0 to avoid min-width: auto aspect-square : box aspect
          ratio 1:1 */
          <div className="mt-3 flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label="Previous league"
              disabled={availableLeagues.length < 2}
              onClick={() => changeLeague(-1)}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-slate-300 bg-white text-xl hover:bg-slate-100 disabled:opacity-40"
            >
              ←
            </button>

            <div className="grid min-w-0 flex-1 grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
              {leagueTeams.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  aria-label={team.name}
                  aria-pressed={pendingTeamId === team.id}
                  onClick={() => setPendingTeamId(team.id)}
                  className={`flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border p-2 text-center transition-colors ${
                    pendingTeamId === team.id
                      ? "border-emerald-700 bg-emerald-50 ring-2 ring-emerald-700/30"
                      : "border-slate-200 hover:border-emerald-700 hover:bg-emerald-50/60"
                  }`}
                >
                  <TeamMark team={team} />
                  <span className="line-clamp-2 w-full text-xs leading-tight font-medium">
                    {team.shortName ?? team.name}
                  </span>
                </button>
              ))}
              {leagueTeams.length === 0 && (
                <p className="col-span-full py-6 text-sm text-slate-600">
                  No teams are available in this league yet.
                </p>
              )}
            </div>

            <button
              type="button"
              aria-label="Next league"
              disabled={availableLeagues.length < 2}
              onClick={() => changeLeague(1)}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-slate-300 bg-white text-xl hover:bg-slate-100 disabled:opacity-40"
            >
              →
            </button>
          </div>
        </section>
      </div>
    </Modal>
  );
}

export default TeamPicker;
