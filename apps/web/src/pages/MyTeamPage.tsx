import { useEffect, useState } from "react";
import Button from "../components/Button";
import LoadingStatus from "../components/LoadingStatus";
import TeamCrest from "../components/TeamCrest";
import { useViewer } from "../hooks/useViewer";
import { fetchMyTeam, type MyTeam, type TeamMatch } from "../services/teams";

function getOutcome(match: TeamMatch, teamId: number) {
  const { home, away } = match.score;
  if (match.status !== "FINISHED" || home === null || away === null) {
    return null;
  }
  const scored = match.homeTeam.externalId === teamId ? home : away;
  const conceded = match.homeTeam.externalId === teamId ? away : home;
  return scored === conceded ? "Draw" : scored > conceded ? "Win" : "Loss";
}

function OutcomeBadge({ outcome }: { outcome: string }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${outcome === "Win" ? "bg-brand-500/15 text-brand-300" : outcome === "Loss" ? "bg-red-500/15 text-red-300" : "bg-midnight-soft text-ink-soft"}`}
    >
      {outcome}
    </span>
  );
}

function ResultRow({ match, teamId }: { match: TeamMatch; teamId: number }) {
  const outcome = getOutcome(match, teamId);
  const { home, away } = match.score;

  return (
    <article className="rounded-2xl border border-line bg-raised p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2 text-xs text-ink-soft sm:text-sm">
        <p className="min-w-0 break-words">
          <time dateTime={match.utcDate}>
            {new Date(match.utcDate).toLocaleDateString(undefined, {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </time>
          {match.matchday !== null && ` · Matchday ${match.matchday}`}
        </p>
        {outcome && <OutcomeBadge outcome={outcome} />}
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <TeamCrest team={match.homeTeam} size="2xl" />
          <p className="w-full break-words text-sm font-semibold sm:text-base">
            {match.homeTeam.shortName ?? match.homeTeam.name}
          </p>
        </div>
        <p
          className="whitespace-nowrap font-display text-3xl font-bold sm:text-4xl"
          aria-label={`Score: ${home} to ${away}`}
        >
          {home} - {away}
        </p>
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <TeamCrest team={match.awayTeam} size="2xl" />
          <p className="w-full break-words text-sm font-semibold sm:text-base">
            {match.awayTeam.shortName ?? match.awayTeam.name}
          </p>
        </div>
      </div>
    </article>
  );
}

function MatchCard({ match, teamId }: { match: TeamMatch; teamId: number }) {
  const finished = match.status === "FINISHED";
  const home = match.score.home;
  const away = match.score.away;
  const outcome = getOutcome(match, teamId);

  return (
    <article className="rounded-2xl border border-line bg-raised p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
        <p>
          {match.competition.name}
          {match.matchday !== null && ` · Matchday ${match.matchday}`}
        </p>
        {outcome && <OutcomeBadge outcome={outcome} />}
      </div>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <TeamCrest team={match.homeTeam} size="2xl" />{" "}
          <p className="w-full break-words text-sm font-semibold">
            {match.homeTeam.shortName ?? match.homeTeam.name}
          </p>
          <span className="text-xs text-ink-faint">Home</span>
        </div>
        <p
          className="whitespace-nowrap font-display text-2xl font-bold sm:text-3xl"
          aria-label={finished ? `Score: ${home} to ${away}` : "Versus"}
        >
          {finished ? `${home} - ${away}` : "vs"}
        </p>
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <TeamCrest team={match.awayTeam} size="2xl" />{" "}
          <p className="w-full break-words text-sm font-semibold">
            {match.awayTeam.shortName ?? match.awayTeam.name}
          </p>
          <span className="text-xs text-ink-faint">Away</span>
        </div>
      </div>
      <p className="mt-5 text-center text-sm text-ink-soft">
        <time dateTime={match.utcDate}>
          {new Date(match.utcDate).toLocaleDateString(undefined, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
          {!finished &&
            match.status === "TIMED" &&
            ` · ${new Date(match.utcDate).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", timeZoneName: "short" })}`}
        </time>
        {!finished &&
          match.status === "SCHEDULED" &&
          " · Kick-off time to be confirmed"}
      </p>
    </article>
  );
}

function MyTeamPage() {
  const { profile } = useViewer();
  const favoriteTeamId = profile?.favoriteTeam?.id;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    data: MyTeam | null;
    loading: boolean;
    error: string;
    favoriteTeamId: number | undefined;
  }>({ data: null, loading: true, error: "", favoriteTeamId });

  useEffect(() => {
    let active = true;
    void fetchMyTeam().then(
      (data) => {
        if (active)
          setState({ data, loading: false, error: "", favoriteTeamId });
      },
      () => {
        if (active)
          setState({
            data: null,
            loading: false,
            error:
              "Could not load your team's matches. Please try again later.",
            favoriteTeamId,
          });
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, favoriteTeamId]);

  const { data, error } = state;
  const loading = state.loading || state.favoriteTeamId !== favoriteTeamId;
  const team = data?.team;
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My team</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Your next league fixture and latest 10 league results.
          </p>
        </div>
      </header>
      {loading ? (
        <LoadingStatus message="Loading your team..." />
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-line bg-raised p-6"
        >
          <p className="text-red-300">{error}</p>
          <Button
            className="mt-4"
            onClick={() => {
              setState({
                data: null,
                loading: true,
                error: "",
                favoriteTeamId,
              });
              setAttempt((value) => value + 1);
            }}
          >
            Retry
          </Button>
        </div>
      ) : data && team ? (
        <>
          <div className="mb-8 flex items-center gap-4 rounded-2xl border border-line bg-raised p-5 sm:p-6">
            <TeamCrest team={team} size="xl" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-300">
                Your favorite team
              </p>
              <h2 className="mt-1 break-words text-xl font-bold sm:text-2xl">
                {team.name}
              </h2>
            </div>
          </div>
          <section aria-labelledby="next-fixture">
            <h2 id="next-fixture" className="mb-4 text-xl font-bold">
              Next fixture
            </h2>
            {data.nextFixture ? (
              <MatchCard match={data.nextFixture} teamId={team.externalId} />
            ) : (
              <p className="rounded-2xl border border-line bg-raised p-6 text-ink-soft">
                No upcoming league fixture is available yet. Check back later.
              </p>
            )}
          </section>
          <section aria-labelledby="latest-results" className="mt-8">
            <h2 id="latest-results" className="mb-4 text-xl font-bold">
              Latest results
            </h2>
            {data.results.length > 0 ? (
              <ul
                aria-label="Latest league results"
                className="flex flex-col gap-3"
              >
                {data.results.map((match) => (
                  <li key={match.id}>
                    <ResultRow match={match} teamId={team.externalId} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-line bg-raised p-6 text-ink-soft">
                No league results are available from the past year.
              </p>
            )}
          </section>
        </>
      ) : (
        <div className="rounded-2xl border border-line bg-raised p-6 text-center sm:p-10">
          <h2 className="text-xl font-semibold">
            You haven't selected a favorite team
          </h2>
          <p className="mt-3 text-ink-soft">
            Go to Edit profile to choose your team and follow their league
            fixtures and results here.
          </p>
          <Button className="mt-6" variant="primary" to="/profile/edit">
            Edit profile
          </Button>
        </div>
      )}
    </div>
  );
}

export default MyTeamPage;
