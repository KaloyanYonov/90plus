import { useState } from "react";
import Button from "../components/Button";
import KalosAmount from "../components/KalosAmount";
import LoadingStatus from "../components/LoadingStatus";
import BadgeIcon from "../components/icons/BadgeIcon";
import { useBadges } from "../hooks/useBadges";
import type { Badge } from "../services/badges";

interface BadgeCardProps {
  badge: Badge;
  kalos: number;
  featured: boolean;
  onPurchase: (badgeId: string) => Promise<void>;
  onFeature: (badgeId: string | null) => Promise<void>;
}

function BadgeCard({
  badge,
  kalos,
  featured,
  onPurchase,
  onFeature,
}: BadgeCardProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const missing = badge.price - kalos;

  function run(action: () => Promise<void>) {
    setIsBusy(true);
    setError("");
    action()
      .then(() => setIsConfirming(false))
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setIsBusy(false));
  }

  return (
    <article
      aria-label={`${badge.name}, ${badge.owned ? "owned" : "locked"}`}
      className={`flex w-full flex-col items-center rounded-2xl border p-5 text-center transition ${featured ? "border-amber-300/60 bg-amber-300/[0.04]" : badge.owned ? "border-amber-300/25 bg-raised" : "border-line bg-raised/60"}`}
    >
      <div className="relative shrink-0">
        <div
          className={`grid size-20 place-items-center overflow-hidden rounded-full ring-2 ${badge.owned ? "bg-linear-to-br from-amber-200 via-amber-400 to-amber-600 text-midnight shadow-lg shadow-amber-500/20 ring-amber-300" : "bg-midnight-soft text-ink-faint ring-line"}`}
        >
          {badge.image ? (
            <img
              src={badge.image}
              alt={`${badge.name} badge`}
              loading="lazy"
              className={`size-full object-cover object-top ${badge.owned ? "" : "opacity-50 grayscale"}`}
            />
          ) : (
            <BadgeIcon name={badge.icon} className="h-8 w-8" />
          )}
        </div>
        {!badge.owned && (
          <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border border-line bg-raised text-ink-soft">
            <BadgeIcon name="lock" className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <h2
        className={`mt-4 text-sm font-semibold ${badge.owned ? "text-ink" : "text-ink-soft"}`}
      >
        {badge.name}
      </h2>
      {!badge.owned && (
        <p className="mt-1 text-xs text-ink-faint">
          <KalosAmount amount={badge.price} iconClassName="h-3.5 w-3.5" />
        </p>
      )}

      <div className="mt-auto flex w-full flex-col items-center gap-2 pt-4">
        {badge.owned ? (
          featured ? (
            <>
              <p className="text-xs font-semibold text-amber-200">
                Shown on your profile
              </p>
              <Button
                variant="ghost"
                size="xs"
                disabled={isBusy}
                onClick={() => run(() => onFeature(null))}
              >
                Hide
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              glove={false}
              disabled={isBusy}
              onClick={() => run(() => onFeature(badge.id))}
              className="w-full"
            >
              Show on profile
            </Button>
          )
        ) : isConfirming ? (
          <>
            <p className="flex flex-wrap items-center justify-center gap-1 text-xs text-ink-soft">
              Spend
              <KalosAmount
                amount={badge.price}
                iconClassName="h-3.5 w-3.5"
                className="font-semibold text-ink"
              />
              ?
            </p>
            <div className="flex w-full gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={isBusy}
                onClick={() => setIsConfirming(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                turf={false}
                disabled={isBusy}
                onClick={() => run(() => onPurchase(badge.id))}
                className="flex-1"
              >
                Confirm
              </Button>
            </div>
          </>
        ) : (
          <>
            <Button
              variant="primary"
              size="sm"
              turf={false}
              disabled={missing > 0}
              onClick={() => setIsConfirming(true)}
              className="w-full"
            >
              Unlock
            </Button>
            {missing > 0 && (
              <p className="flex items-center gap-1 text-xs text-ink-faint">
                Need
                <KalosAmount amount={missing} iconClassName="h-3 w-3" />
                more
              </p>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="text-xs text-red-300">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}

function BadgesPage() {
  const { shop, isLoading, error, retry, purchase, feature } = useBadges();
  const owned = shop?.badges.filter((badge) => badge.owned).length ?? 0;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Badges</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Spend the Kalos you earn from predictions on the badges you want, then
          pick one to show on your profile.
        </p>
      </header>

      {isLoading ? (
        <LoadingStatus message="Loading badges..." />
      ) : error || !shop ? (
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
          <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
            <div className="bg-raised px-4 py-3">
              <p className="text-[11px] font-semibold tracking-wider text-ink-faint uppercase">
                Balance
              </p>
              <p className="mt-1 text-xl font-bold">
                <KalosAmount amount={shop.kalos} iconClassName="h-5 w-5" />
              </p>
            </div>
            <div className="bg-raised px-4 py-3">
              <p className="text-[11px] font-semibold tracking-wider text-ink-faint uppercase">
                Collection
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {owned}
                <span className="text-sm font-medium text-ink-faint">
                  /{shop.badges.length}
                </span>
              </p>
            </div>
          </div>
          <ul
            aria-label="Badges"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
          >
            {shop.badges.map((badge) => (
              <li key={badge.id} className="flex">
                <BadgeCard
                  badge={badge}
                  kalos={shop.kalos}
                  featured={shop.featuredBadgeId === badge.id}
                  onPurchase={purchase}
                  onFeature={feature}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default BadgesPage;
