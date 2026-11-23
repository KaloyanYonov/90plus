import { db } from "../db.js";
import { findKalosBalance } from "./predictions.js";

export async function listOwnedBadgeIds(userId: number) {
  const rows = await db
    .selectFrom("user_badges")
    .select("badge_id")
    .where("user_id", "=", userId)
    .execute();
  return rows.map((row) => row.badge_id);
}

export async function findFeaturedBadgeId(userId: number) {
  const row = await db
    .selectFrom("users")
    .select("featured_badge_id")
    .where("id", "=", userId)
    .executeTakeFirst();
  return row?.featured_badge_id ?? null;
}

export function purchaseBadge(
  userId: number,
  badge: { id: string; price: number },
) {
  return db.transaction().execute(async (transaction) => {
    await transaction
      .selectFrom("users")
      .select("id")
      .where("id", "=", userId)
      .forUpdate()
      .executeTakeFirst();

    const owned = await transaction
      .selectFrom("user_badges")
      .select("badge_id")
      .where("user_id", "=", userId)
      .where("badge_id", "=", badge.id)
      .executeTakeFirst();
    if (owned) return { outcome: "owned" as const };

    const balance = await findKalosBalance(userId, transaction);
    if (balance < badge.price) {
      return {
        outcome: "insufficient" as const,
        missing: badge.price - balance,
      };
    }

    await transaction
      .insertInto("user_badges")
      .values({ user_id: userId, badge_id: badge.id, price: badge.price })
      .execute();
    await transaction
      .updateTable("users")
      .set({ featured_badge_id: badge.id })
      .where("id", "=", userId)
      .where("featured_badge_id", "is", null)
      .execute();
    return { outcome: "purchased" as const };
  });
}

export async function setFeaturedBadge(userId: number, badgeId: string | null) {
  if (badgeId !== null) {
    const owned = await db
      .selectFrom("user_badges")
      .select("badge_id")
      .where("user_id", "=", userId)
      .where("badge_id", "=", badgeId)
      .executeTakeFirst();
    if (!owned) return "not-owned" as const;
  }

  await db
    .updateTable("users")
    .set({ featured_badge_id: badgeId })
    .where("id", "=", userId)
    .execute();
  return "updated" as const;
}
