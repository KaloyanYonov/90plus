const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export interface Profile {
  onboarded: boolean;
  first_name: string | null;
  last_name: string | null;
  favorite_team_id: number | null;
  profile_picture_url: string | null;
}

export interface OnboardingInput {
  firstName: string;
  lastName: string;
  favoriteTeamId: number;
  profilePictureUrl: string;
}

export async function fetchProfile(): Promise<Profile> {
  const response = await fetch(`${API_URL}/me`, { credentials: "include" });
  if (!response.ok) throw new Error("Could not load your profile");
  return (await response.json()).user;
}

export async function saveOnboarding(input: OnboardingInput): Promise<Profile> {
  const response = await fetch(`${API_URL}/me/onboarding`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Could not save setup");
  return body.user;
}

export async function logout() {
  const response = await fetch(`${API_URL}/logout`, {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok) throw new Error("Logout failed");
}
