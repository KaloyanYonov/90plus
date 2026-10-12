import type { UserProfile } from "../services/users";

export function profileDisplayName(
  profile: Pick<UserProfile, "id" | "firstName" | "lastName">,
): string {
  const fullName = [profile.firstName, profile.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return fullName || `No Name #${profile.id}`;
}

export function profileBio(profile: Pick<UserProfile, "bio">): string {
  return profile.bio?.trim() || "This user doesn't have a bio yet.";
}

export function favoriteTeamLabel(
  profile: Pick<UserProfile, "favoriteTeam">,
): string {
  return profile.favoriteTeam?.name ?? "Neutral";
}
