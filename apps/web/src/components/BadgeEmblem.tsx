import BadgeIcon from "./icons/BadgeIcon";
import type { FeaturedBadge } from "../services/users";
import { BADGE_TIERS } from "../utils/badges";

interface BadgeEmblemProps {
  badge: Pick<FeaturedBadge, "name" | "icon" | "tier">;
  size?: "xs" | "sm" | "lg";
  locked?: boolean;
  decorative?: boolean;
}

const SIZES = {
  xs: { emblem: "size-5 ring-1", icon: "h-3 w-3" },
  sm: { emblem: "size-6 ring-1", icon: "h-3.5 w-3.5" },
  lg: { emblem: "size-24 ring-2 shadow-lg", icon: "h-14 w-14" },
};

function BadgeEmblem({
  badge,
  size = "sm",
  locked = false,
  decorative = false,
}: BadgeEmblemProps) {
  const label = `${badge.name} badge`;
  const look = locked
    ? "bg-midnight-soft text-ink-faint ring-line"
    : `bg-linear-to-br text-midnight ${BADGE_TIERS[badge.tier].emblem}`;

  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : label}
      className={`grid shrink-0 place-items-center rounded-full ${SIZES[size].emblem} ${look}`}
    >
      <BadgeIcon name={badge.icon} className={SIZES[size].icon} />
    </span>
  );
}

export default BadgeEmblem;
