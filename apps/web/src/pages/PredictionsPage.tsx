import { useState, type SubmitEvent } from "react";
import Button from "../components/Button";
import KalosAmount from "../components/KalosAmount";
import LoadingStatus from "../components/LoadingStatus";
import TeamCrest from "../components/TeamCrest";
import TrashIcon from "../components/icons/TrashIcon";
import { usePredictions } from "../hooks/usePredictions";
import type {
  Prediction,
  PredictionFixture,
  PredictionScore,
} from "../services/predictions";

const MAX_GOALS = 20;

function formatDay(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatWeek(start: string) {
  const options = {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  } as const;
  const first = new Date(start);
  const last = new Date(first);
  last.setUTCDate(last.getUTCDate() + 6);
  return `${first.toLocaleDateString(undefined, options)} – ${last.toLocaleDateString(undefined, options)}`;
}

function parseGoals(value: string) {
  if (!/^\d{1,2}$/.test(value)) return null;
  const goals = Number(value);
  return goals <= MAX_GOALS ? goals : null;
}

function teamLabel(team: { name: string; shortName: string | null }) {
  return team.shortName ?? team.name;
}

function groupByDay(fixtures: PredictionFixture[]) {
  const days = new Map<string, PredictionFixture[]>();
  for (const fixture of fixtures) {
    const day = formatDay(fixture.utcDate);
    days.set(day, [...(days.get(day) ?? []), fixture]);
  }
  return [...days.entries()];
}

const sectionLabel =
  "text-[11px] font-semibold tracking-wider text-ink-faint uppercase";

interface FixtureRowProps {
  fixture: PredictionFixture;
  weekFull: boolean;
  onSave: (matchId: number, score: PredictionScore) => Promise<void>;
  onRemove: (matchId: number) => Promise<void>;
}

function FixtureRow({ fixture, weekFull, onSave, onRemove }: FixtureRowProps) {
  const { prediction } = fixture;
  const [home, setHome] = useState(prediction ? String(prediction.home) : "");
  const [away, setAway] = useState(prediction ? String(prediction.away) : "");
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const homeGoals = parseGoals(home);
  const awayGoals = parseGoals(away);
  const locked = weekFull && prediction === null;
  const unchanged =
    prediction !== null &&
    prediction.home === homeGoals &&
    prediction.away === awayGoals;
  const homeName = teamLabel(fixture.homeTeam);
  const awayName = teamLabel(fixture.awayTeam);

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (homeGoals === null || awayGoals === null || isBusy) return;
    setIsBusy(true);
    setMessage("");
    setError("");
    onSave(fixture.id, { home: homeGoals, away: awayGoals })
      .then(() => setMessage("Prediction saved"))
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setIsBusy(false));
  }

  function handleRemove() {
    if (isBusy) return;
    setIsBusy(true);
    setMessage("");
    setError("");
    onRemove(fixture.id)
      .then(() => {
        setHome("");
        setAway("");
        setMessage("Prediction removed");
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setIsBusy(false));
  }

  const inputClass =
    "h-9 w-10 rounded-lg border border-line bg-midnight text-center text-base font-semibold tabular-nums text-ink transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25 focus:outline-none disabled:opacity-40";

  return (
    <article
      aria-label={`${homeName} vs ${awayName}`}
      className={`px-4 py-3 transition sm:px-5 ${prediction ? "bg-brand-500/[0.04]" : ""}`}
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:flex-nowrap"
      >
        <p className="w-full text-xs text-ink-soft tabular-nums sm:w-12 sm:shrink-0">
          <time dateTime={fixture.utcDate}>
            {fixture.status === "TIMED" ? formatTime(fixture.utcDate) : "TBC"}
          </time>
        </p>
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          <div className="flex min-w-0 items-center justify-end gap-2">
            <p className="truncate text-sm font-medium">{homeName}</p>
            <TeamCrest team={fixture.homeTeam} size="sm" />
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              aria-label={`${homeName} goals`}
              value={home}
              maxLength={2}
              disabled={locked || isBusy}
              onChange={(event) => setHome(event.target.value)}
              className={inputClass}
            />
            <span aria-hidden="true" className="text-ink-faint">
              :
            </span>
            <input
              type="text"
              inputMode="numeric"
              aria-label={`${awayName} goals`}
              value={away}
              maxLength={2}
              disabled={locked || isBusy}
              onChange={(event) => setAway(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <TeamCrest team={fixture.awayTeam} size="sm" />
            <p className="truncate text-sm font-medium">{awayName}</p>
          </div>
        </div>
        <div className="flex w-full items-center justify-end gap-1 sm:w-32 sm:shrink-0">
          {locked ? (
            <p className="text-xs text-ink-faint">Weekly limit reached</p>
          ) : (
            <>
              {prediction && (
                <Button
                  variant="ghost"
                  size="xs"
                  aria-label="Remove prediction"
                  title="Remove prediction"
                  disabled={isBusy}
                  onClick={handleRemove}
                  className="h-8 w-8 hover:text-red-300"
                >
                  <TrashIcon className="h-4 w-4" />
                </Button>
              )}
              <Button
                type="submit"
                variant={prediction ? "secondary" : "primary"}
                size="sm"
                turf={false}
                glove={false}
                disabled={
                  isBusy ||
                  homeGoals === null ||
                  awayGoals === null ||
                  unchanged
                }
                className="min-w-20"
              >
                {prediction ? "Update" : "Predict"}
              </Button>
            </>
          )}
        </div>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-right text-xs text-red-300">
          {error}
        </p>
      )}
      {message && !error && (
        <p role="status" className="mt-2 text-right text-xs text-brand-300">
          {message}
        </p>
      )}
    </article>
  );
}

function ResultBadge({ prediction }: { prediction: Prediction }) {
  const { status, points } = prediction;
  if (status !== "settled" || points === null) {
    return (
      <span className="shrink-0 rounded-md border border-line px-2 py-0.5 text-xs font-medium text-ink-soft">
        {status === "void" ? "Void" : "Pending"}
      </span>
    );
  }
  return (
    <span
      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${points > 0 ? "bg-amber-300/10 text-amber-200" : "bg-midnight-soft text-ink-soft"}`}
    >
      <KalosAmount amount={points} signed iconClassName="h-3.5 w-3.5" />
    </span>
  );
}

function HistoryRow({ prediction }: { prediction: Prediction }) {
  const { predicted, result } = prediction;
  return (
    <article className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">
          {teamLabel(prediction.homeTeam)} vs {teamLabel(prediction.awayTeam)}
        </p>
        <p className="mt-0.5 truncate text-xs text-ink-soft">
          {prediction.competition.name} ·{" "}
          <time dateTime={prediction.kickoffAt}>
            {new Date(prediction.kickoffAt).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
            })}
          </time>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <dl className="hidden gap-4 text-right text-xs sm:flex">
          <div>
            <dt className="text-ink-faint">Pick</dt>
            <dd className="font-semibold tabular-nums">
              {predicted.home}–{predicted.away}
            </dd>
          </div>
          <div>
            <dt className="text-ink-faint">Final</dt>
            <dd className="font-semibold tabular-nums">
              {result ? `${result.home}–${result.away}` : "—"}
            </dd>
          </div>
        </dl>
        <p className="text-xs tabular-nums text-ink-soft sm:hidden">
          {predicted.home}–{predicted.away}
          {result && ` / ${result.home}–${result.away}`}
        </p>
        <ResultBadge prediction={prediction} />
      </div>
    </article>
  );
}

function PredictionsPage() {
  const { board, mine, isLoading, error, retry, save, remove } =
    usePredictions();
  const [selectedLeague, setSelectedLeague] = useState<string | null>(null);

  const leagues = board
    ? [
        ...new Map(
          board.fixtures.map((fixture) => [
            fixture.competition.code,
            fixture.competition,
          ]),
        ).values(),
      ].sort((a, b) => a.name.localeCompare(b.name))
    : [];
  const league =
    leagues.find((entry) => entry.code === selectedLeague) ?? leagues[0];
  const fixtures =
    board?.fixtures.filter(
      (fixture) => fixture.competition.code === league?.code,
    ) ?? [];

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Predictions</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-soft">
          Up to {board?.weeklyLimit ?? 10} picks per week. Exact score
          <KalosAmount amount={3} className="font-semibold text-ink" />
          · correct result
          <KalosAmount amount={1} className="font-semibold text-ink" />
        </p>
      </header>

      {isLoading ? (
        <LoadingStatus message="Loading fixtures..." />
      ) : error || !board || !mine ? (
        <div
          role="alert"
          className="rounded-2xl border border-line bg-raised p-6"
        >
          <p className="text-red-300">{error}</p>
          <Button className="mt-4" onClick={retry}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
            <div className="bg-raised px-4 py-3">
              <p className={sectionLabel}>Balance</p>
              <p className="mt-1 text-xl font-bold">
                <KalosAmount amount={mine.kalos} iconClassName="h-5 w-5" />
              </p>
            </div>
            <div
              role="group"
              aria-label="Weekly predictions used"
              className="bg-raised px-4 py-3"
            >
              <p className={sectionLabel}>
                {board.week ? formatWeek(board.week.start) : "This week"}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {board.week?.used ?? 0}
                <span className="text-sm font-medium text-ink-faint">
                  /{board.weeklyLimit}
                </span>
              </p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-midnight-soft">
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{
                    width: `${Math.min(100, ((board.week?.used ?? 0) / board.weeklyLimit) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <section aria-labelledby="upcoming-fixtures">
            <h2 id="upcoming-fixtures" className="mb-3 text-lg font-semibold">
              Upcoming fixtures
            </h2>
            {leagues.length === 0 ? (
              <p className="rounded-2xl border border-line bg-raised p-6 text-sm text-ink-soft">
                No league fixtures are open for predictions right now. Check
                back later.
              </p>
            ) : (
              <>
                <div
                  role="tablist"
                  aria-label="League"
                  className="mb-3 flex gap-1 overflow-x-auto rounded-xl border border-line bg-raised p-1"
                >
                  {leagues.map((entry) => (
                    <Button
                      key={entry.code}
                      variant="tab"
                      role="tab"
                      aria-selected={entry.code === league?.code}
                      onClick={() => setSelectedLeague(entry.code)}
                      title={entry.name}
                      className="flex-1 whitespace-nowrap max-sm:px-2"
                    >
                      {entry.emblem && (
                        <span className="grid size-7 place-items-center rounded-md bg-white p-0.5 sm:hidden">
                          <img
                            src={entry.emblem}
                            alt=""
                            className="max-h-full max-w-full object-contain"
                          />
                        </span>
                      )}
                      <span className={entry.emblem ? "max-sm:sr-only" : ""}>
                        {entry.name}
                      </span>
                    </Button>
                  ))}
                </div>
                <div
                  role="list"
                  aria-label={`${league?.name} fixtures`}
                  className="overflow-hidden rounded-2xl border border-line bg-raised"
                >
                  {groupByDay(fixtures).map(([day, dayFixtures]) => (
                    <div key={day}>
                      <h3
                        className={`border-b border-line bg-midnight/50 px-4 py-2 sm:px-5 ${sectionLabel}`}
                      >
                        {day}
                      </h3>
                      <div className="divide-y divide-line border-b border-line">
                        {dayFixtures.map((fixture) => (
                          <div role="listitem" key={fixture.id}>
                            <FixtureRow
                              fixture={fixture}
                              weekFull={
                                (board.week?.used ?? 0) >= board.weeklyLimit
                              }
                              onSave={save}
                              onRemove={remove}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <section aria-labelledby="your-predictions" className="mt-10">
            <h2 id="your-predictions" className="mb-3 text-lg font-semibold">
              Your predictions
            </h2>
            {mine.predictions.length > 0 ? (
              <ul
                aria-label="Your predictions"
                className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-raised"
              >
                {mine.predictions.map((prediction) => (
                  <li key={prediction.matchId}>
                    <HistoryRow prediction={prediction} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-line bg-raised p-6 text-sm text-ink-soft">
                You haven't made any predictions yet.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default PredictionsPage;
