import type { PostAuthor } from "./posts";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const REACTION_TYPES = ["like", "dislike"] as const;

export type ReactionType = (typeof REACTION_TYPES)[number];

export interface Reactions {
  counts: Record<ReactionType, number>;
  viewerReaction: ReactionType | null;
}

export type ReactionTarget = "posts" | "comments";

export interface ReactorPage {
  users: PostAuthor[];
  nextCursor: string | null;
}

export async function fetchReactors(
  target: ReactionTarget,
  id: number,
  type: ReactionType,
  cursor: string | null,
): Promise<ReactorPage> {
  const query = new URLSearchParams({ type });
  if (cursor) query.set("cursor", cursor);

  const response = await fetch(
    `${API_URL}/${target}/${id}/reactions?${query}`,
    { credentials: "include" },
  ).catch(() => {
    throw new Error("Could not load these reactions. Please try again.");
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not load these reactions");
  }
  return await response.json();
}

async function send(
  target: ReactionTarget,
  id: number,
  type: ReactionType | null,
): Promise<Reactions> {
  const response = await fetch(`${API_URL}/${target}/${id}/reactions`, {
    method: type === null ? "DELETE" : "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...(type === null ? {} : { body: JSON.stringify({ type }) }),
  }).catch(() => {
    throw new Error("Could not save your reaction. Please try again.");
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not save your reaction");
  }
  return (await response.json()).reactions;
}

export function setReaction(
  target: ReactionTarget,
  id: number,
  type: ReactionType,
) {
  return send(target, id, type);
}

export function clearReaction(target: ReactionTarget, id: number) {
  return send(target, id, null);
}

export function applyReaction(
  reactions: Reactions,
  type: ReactionType | null,
): Reactions {
  const counts = { ...reactions.counts };
  const previous = reactions.viewerReaction;

  if (previous) counts[previous] = Math.max(counts[previous] - 1, 0);
  if (type) counts[type] += 1;

  return { counts, viewerReaction: type };
}
