import type { BadgeTier } from "../services/badges";

export const BADGE_TIERS: Record<
  BadgeTier,
  { label: string; emblem: string; chip: string; featured: string }
> = {
  bronze: {
    label: "Bronze",
    emblem:
      "from-bronze-300 via-bronze-500 to-bronze-700 ring-bronze-500 shadow-bronze-700/30",
    chip: "border-bronze-300/30 bg-bronze-300/10 text-bronze-200",
    featured: "border-bronze-300/60 bg-bronze-300/[0.04] text-bronze-200",
  },
  silver: {
    label: "Silver",
    emblem:
      "from-silver-200 via-silver-500 to-silver-700 ring-silver-500 shadow-silver-700/30",
    chip: "border-silver-300/30 bg-silver-300/10 text-silver-200",
    featured: "border-silver-300/60 bg-silver-300/[0.04] text-silver-200",
  },
  gold: {
    label: "Gold",
    emblem:
      "from-gold-300 via-gold-500 to-gold-700 ring-gold-500 shadow-gold-700/30",
    chip: "border-gold-300/30 bg-gold-300/10 text-gold-200",
    featured: "border-gold-300/60 bg-gold-300/[0.04] text-gold-200",
  },
  elite: {
    label: "Elite",
    emblem:
      "from-brand-300 via-brand-500 to-brand-800 ring-brand-500 shadow-brand-800/30",
    chip: "border-brand-300/30 bg-brand-500/10 text-brand-200",
    featured: "border-brand-300/60 bg-brand-500/[0.06] text-brand-200",
  },
};
