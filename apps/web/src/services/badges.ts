const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export type BadgeTier = "bronze" | "silver" | "gold" | "elite";

export interface Badge {
  id: string;
  name: string;
  icon: string;
  tier: BadgeTier;
  price: number;
  owned: boolean;
}

export interface BadgeShop {
  kalos: number;
  featuredBadgeId: string | null;
  badges: Badge[];
}

async function readShop(response: Response, fallback: string) {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? fallback);
  }
  return (await response.json()) as BadgeShop;
}

export async function fetchBadges(): Promise<BadgeShop> {
  const response = await fetch(`${API_URL}/me/badges`, {
    credentials: "include",
  });
  return readShop(response, "Could not load your badges");
}

export async function purchaseBadge(badgeId: string): Promise<BadgeShop> {
  const response = await fetch(`${API_URL}/me/badges/${badgeId}`, {
    method: "POST",
    credentials: "include",
  });
  return readShop(response, "Could not unlock this badge");
}

export async function setFeaturedBadge(
  badgeId: string | null,
): Promise<BadgeShop> {
  const response = await fetch(`${API_URL}/me/featured-badge`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ badgeId }),
  });
  return readShop(response, "Could not update your profile badge");
}
