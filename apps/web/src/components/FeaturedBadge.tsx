import BadgeIcon from "./icons/BadgeIcon";
import type { FeaturedBadge as FeaturedBadgeData } from "../services/users";

interface FeaturedBadgeProps {
  badge: FeaturedBadgeData;
  className?: string;
}

function FeaturedBadge({ badge, className = "" }: FeaturedBadgeProps) {
  return (
    <span
      title={`${badge.name} badge`}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-300/10 py-0.5 pr-2.5 pl-0.5 text-xs font-semibold text-amber-100 ${className}`}
    >
      <span className="grid size-5 shrink-0 place-items-center overflow-hidden rounded-full bg-linear-to-br from-amber-200 to-amber-500 text-midnight">
        {badge.image ? (
          <img
            src={badge.image}
            alt=""
            className="size-full object-cover object-top"
          />
        ) : (
          <BadgeIcon name={badge.icon} className="h-3 w-3" />
        )}
      </span>
      <span className="truncate">{badge.name}</span>
    </span>
  );
}

export default FeaturedBadge;
