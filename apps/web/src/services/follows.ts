import type { UserSearchPage } from "./users";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export type FollowDirection = "followers" | "following";

export async function fetchFollows(
  userId: number,
  direction: FollowDirection,
  cursor: string | null,
): Promise<UserSearchPage> {
  const url = new URL(`${API_URL}/users/${userId}/${direction}`);
  if (cursor) url.searchParams.set("cursor", cursor);
  const response = await fetch(url.toString(), { credentials: "include" });
  if (!response.ok)
    throw new Error("Could not load this list. Please try again.");
  return await response.json();
}

export interface FollowSummary {
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
}

export async function setFollowing(
  userId: number,
  following: boolean,
): Promise<FollowSummary> {
  const response = await fetch(`${API_URL}/users/${userId}/follow`, {
    method: following ? "PUT" : "DELETE",
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Could not update your follow. Please try again.");
  }
  return await response.json();
}
