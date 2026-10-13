const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export interface CurrentUser {
  id: number;
  email: string;
  username: string;
}

export interface ProfileTeam {
  id: number;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestUrl: string | null;
}

export interface UserProfile {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
  bio: string | null;
  profilePictureUrl: string | null;
  favoriteTeam: ProfileTeam | null;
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
