import BadgeEmblem from "./BadgeEmblem";
import type { FeaturedBadge as FeaturedBadgeData } from "../services/users";
import { BADGE_TIERS } from "../utils/badges";

interface FeaturedBadgeProps {
  badge: FeaturedBadgeData;
  className?: string;
}

function FeaturedBadge({ badge, className = "" }: FeaturedBadgeProps) {
  return (
    <span
      title={`${badge.name} badge`}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-xs font-semibold ${BADGE_TIERS[badge.tier].chip} ${className}`}
    >
      <BadgeEmblem badge={badge} size="xs" decorative />
      <span className="truncate">{badge.name}</span>
    </span>
  );
}

export default FeaturedBadge;
