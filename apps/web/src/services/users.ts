import { uploadImage } from "./images";
import type { FollowSummary } from "./follows";
import type { BadgeTier } from "./badges";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export interface CurrentUser {
  id: number;
  email: string;
  username: string;
  onboardingCompleted: boolean;
}

export interface ProfileTeam {
  id: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
}

export interface UserProfile extends FollowSummary {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
  bio: string | null;
  profilePictureUrl: string | null;
  coverPictureUrl: string | null;
  favoriteTeam: ProfileTeam | null;
  kalos: number | null;
  featuredBadge: FeaturedBadge | null;
}

export interface FeaturedBadge {
  id: string;
  name: string;
  icon: string;
  tier: BadgeTier;
}

export interface ProfileUpdate {
  firstName?: string | null;
  lastName?: string | null;
  bio?: string | null;
  profilePictureUrl?: string | null;
  coverPictureUrl?: string | null;
  favoriteTeamId?: number | null;
  onboardingCompleted?: true;
}

export type ProfileImage = "avatar" | "cover";

export const USER_SEARCH_MIN_LENGTH = 2;
export const USER_SEARCH_MAX_LENGTH = 50;

export interface UserSearchResult {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
  favoriteTeam: Omit<ProfileTeam, "id"> | null;
}

export interface UserSearchPage {
  users: UserSearchResult[];
  nextCursor: string | null;
}

export async function searchUsers(
  query: string,
  cursor: string | null,
): Promise<UserSearchPage> {
  const url = new URL(`${API_URL}/users`);
  url.searchParams.set("q", query);
  if (cursor) url.searchParams.set("cursor", cursor);

  const response = await fetch(url.toString(), { credentials: "include" });
  if (!response.ok) throw new Error("Could not search for users");
  return await response.json();
}

export async function fetchCurrentUser(): Promise<CurrentUser> {
  const response = await fetch(`${API_URL}/me`, { credentials: "include" });
  if (!response.ok) throw new Error("Could not load your session");
  return (await response.json()).user;
}

export async function fetchUserProfile(
  id: number,
): Promise<UserProfile | null> {
  const response = await fetch(`${API_URL}/users/${id}`, {
    credentials: "include",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Could not load this profile");
  return (await response.json()).user;
}

export async function updateMyProfile(profile: ProfileUpdate): Promise<void> {
  const response = await fetch(`${API_URL}/me/profile`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(profile),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not save your profile");
  }
}

export function uploadProfileImage(
  image: ProfileImage,
  file: File,
): Promise<string> {
  return uploadImage(image, file).then((uploaded) => uploaded.url);
}
