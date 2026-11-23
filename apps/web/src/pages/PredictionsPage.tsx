import { useState, type FormEvent } from "react";
import Button from "../components/Button";
import LoadingStatus from "../components/LoadingStatus";
import TeamCrest from "../components/TeamCrest";
import { usePredictions } from "../hooks/usePredictions";
import type {
  Prediction,
  PredictionFixture,
  PredictionScore,
} from "../services/predictions";

const MAX_GOALS = 20;

function formatKickoff(utcDate: string, confirmed: boolean) {
  const date = new Date(utcDate);
  const day = date.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return confirmed
    ? `${day} · ${date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`
    : `${day} · Kick-off time to be confirmed`;
}

function formatWeek(start: string) {
  return new Date(start).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function parseGoals(value: string) {
  if (!/^\d{1,2}$/.test(value)) return null;
  const goals = Number(value);
  return goals <= MAX_GOALS ? goals : null;
}

function teamLabel(team: { name: string; shortName: string | null }) {
  return team.shortName ?? team.name;
}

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

  function handleSubmit(event: FormEvent) {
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
    "h-12 w-14 rounded-xl border border-line bg-midnight text-center font-display text-xl font-bold text-ink transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 focus:outline-none disabled:opacity-50";

  return (
    <article
      aria-label={`${homeName} vs ${awayName}`}
      className="rounded-2xl border border-line bg-raised p-4 sm:p-5"
    >
      <p className="text-xs text-ink-soft">
        <time dateTime={fixture.utcDate}>
          {formatKickoff(fixture.utcDate, fixture.status === "TIMED")}
        </time>
        {fixture.matchday !== null && ` · Matchday ${fixture.matchday}`}
      </p>
      <form onSubmit={handleSubmit} className="mt-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
          <div className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row sm:justify-end sm:text-right">
            <p className="order-2 w-full break-words text-sm font-semibold sm:order-1">
              {homeName}
            </p>
            <div className="sm:order-2">
              <TeamCrest team={fixture.homeTeam} />
            </div>
          </div>
          <div className="flex items-center gap-2">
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
            <span aria-hidden="true" className="font-bold text-ink-faint">
              -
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
          <div className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
            <TeamCrest team={fixture.awayTeam} />
            <p className="w-full break-words text-sm font-semibold">
              {awayName}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {locked ? (
            <p className="text-sm text-ink-soft">
              Weekly limit reached. Remove a prediction from this week to pick
              this match.
            </p>
          ) : (
            <>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={
                  isBusy ||
                  homeGoals === null ||
                  awayGoals === null ||
                  unchanged
                }
              >
                {prediction ? "Save" : "Predict"}
              </Button>
              {prediction && (
                <Button
                  variant="danger"
                  size="sm"
                  disabled={isBusy}
                  onClick={handleRemove}
                >
                  Remove
                </Button>
              )}
            </>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-3 text-center text-sm text-red-300">
            {error}
          </p>
        )}
        {message && !error && (
          <p role="status" className="mt-3 text-center text-sm text-brand-300">
            {message}
          </p>
        )}
      </form>
    </article>
  );
}

function PointsBadge({ prediction }: { prediction: Prediction }) {
  const { status, points } = prediction;
  const label =
    status === "pending"
      ? "Pending"
      : status === "void"
        ? "Void"
        : points
          ? `+${points} Kalos`
          : "0 Kalos";
  const tone =
    status === "settled" && points
      ? "bg-brand-500/15 text-brand-300"
      : "bg-midnight-soft text-ink-soft";
  return (
    <span
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${tone}`}
    >
      {label}
    </span>
  );
}

function HistoryRow({ prediction }: { prediction: Prediction }) {
  const { predicted, result } = prediction;
  return (
    <article className="rounded-2xl border border-line bg-raised p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-ink-soft">
        <p className="min-w-0 break-words">
          {prediction.competition.name} ·{" "}
          <time dateTime={prediction.kickoffAt}>
            {new Date(prediction.kickoffAt).toLocaleDateString(undefined, {
              weekday: "short",
              day: "numeric",
              month: "short",
            })}
          </time>
        </p>
        <PointsBadge prediction={prediction} />
      </div>
      <p className="mt-3 break-words font-semibold">
        {teamLabel(prediction.homeTeam)} vs {teamLabel(prediction.awayTeam)}
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        Your pick: {predicted.home} - {predicted.away}
        {result && ` · Final score: ${result.home} - ${result.away}`}
      </p>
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
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Predictions</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Predict up to {board?.weeklyLimit ?? 10} matches a week. Exact
            score: 3 Kalos · Right result: 1 Kalos.
          </p>
        </div>
        {mine && (
          <p
            aria-label={`Kalos balance: ${mine.kalos}`}
            className="rounded-2xl border border-line bg-raised px-5 py-3 text-right"
          >
            <span className="block font-display text-2xl font-bold text-brand-300">
              {mine.kalos}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Kalos
            </span>
          </p>
        )}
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
          <section aria-labelledby="upcoming-fixtures">
            <h2 id="upcoming-fixtures" className="mb-3 text-xl font-bold">
              Upcoming fixtures
            </h2>
            {board.weeks.length > 0 && (
              <ul
                aria-label="Weekly predictions used"
                className="mb-4 flex flex-wrap gap-2 text-sm"
              >
                {board.weeks.map((week) => (
                  <li
                    key={week.start}
                    className="rounded-full border border-line bg-raised px-3 py-1 text-ink-soft"
                  >
                    Week of {formatWeek(week.start)}:{" "}
                    <span className="font-semibold text-ink">
                      {week.used}/{board.weeklyLimit}
                    </span>{" "}
                    used
                  </li>
                ))}
              </ul>
            )}
            {leagues.length === 0 ? (
              <p className="rounded-2xl border border-line bg-raised p-6 text-ink-soft">
                No league fixtures are open for predictions right now. Check
                back later.
              </p>
            ) : (
              <>
                <div
                  role="tablist"
                  aria-label="League"
                  className="mb-4 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-raised p-1"
                >
                  {leagues.map((entry) => (
                    <Button
                      key={entry.code}
                      variant="tab"
                      role="tab"
                      aria-selected={entry.code === league?.code}
                      onClick={() => setSelectedLeague(entry.code)}
                      className="flex-1 whitespace-nowrap"
                    >
                      {entry.name}
                    </Button>
                  ))}
                </div>
                <ul
                  aria-label={`${league?.name} fixtures`}
                  className="flex flex-col gap-3"
                >
                  {fixtures.map((fixture) => {
                    const week = board.weeks.find(
                      (entry) => entry.start === fixture.weekStart,
                    );
                    return (
                      <li key={fixture.id}>
                        <FixtureRow
                          fixture={fixture}
                          weekFull={
                            week !== undefined && week.used >= board.weeklyLimit
                          }
                          onSave={save}
                          onRemove={remove}
                        />
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>

          <section aria-labelledby="your-predictions" className="mt-10">
            <h2 id="your-predictions" className="mb-4 text-xl font-bold">
              Your predictions
            </h2>
            {mine.predictions.length > 0 ? (
              <ul aria-label="Your predictions" className="flex flex-col gap-3">
                {mine.predictions.map((prediction) => (
                  <li key={prediction.matchId}>
                    <HistoryRow prediction={prediction} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-line bg-raised p-6 text-ink-soft">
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
