export const REACTION_TYPES = ["like", "dislike"] as const;

export type ReactionType = (typeof REACTION_TYPES)[number];

export type ReactionCounts = Record<ReactionType, number>;

export function emptyReactionCounts(): ReactionCounts {
  return { like: 0, dislike: 0 };
}
