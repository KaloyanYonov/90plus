import Router from "@koa/router";
import { z } from "zod";
import { requireAuth } from "../middleware/requireAuth.js";
import { BADGES } from "../constants/badges.js";
import {
  findFeaturedBadgeId,
  listOwnedBadgeIds,
  purchaseBadge,
  setFeaturedBadge,
} from "../repositories/badges.js";
import { findKalosBalance } from "../repositories/predictions.js";
import { settleDuePredictions } from "../services/predictionSettlement.js";

export const badgesRouter = new Router();

const featuredBadgeSchema = z
  .object({ badgeId: z.string().nullable() })
  .strict();

async function badgeState(userId: number) {
  const [kalos, owned, featuredBadgeId] = await Promise.all([
    findKalosBalance(userId),
    listOwnedBadgeIds(userId),
    findFeaturedBadgeId(userId),
  ]);
  return {
    kalos,
    featuredBadgeId,
    badges: BADGES.map((badge) => ({
      id: badge.id,
      name: badge.name,
      icon: badge.icon,
      image: badge.image,
      price: badge.price,
      owned: owned.includes(badge.id),
    })),
  };
}

badgesRouter.get("/me/badges", requireAuth, async (ctx) => {
  try {
    await settleDuePredictions();
  } catch (error) {
    ctx.app.emit("error", error, ctx);
  }
  ctx.body = await badgeState(ctx.state.userId);
});

badgesRouter.post("/me/badges/:badgeId", requireAuth, async (ctx) => {
  const badge = BADGES.find((entry) => entry.id === ctx.params.badgeId);
  if (!badge) {
    ctx.status = 404;
    ctx.body = { error: "Badge not found" };
    return;
  }

  const result = await purchaseBadge(ctx.state.userId, badge);
  if (result.outcome === "owned") {
    ctx.status = 409;
    ctx.body = { error: "You already own this badge" };
    return;
  }
  if (result.outcome === "insufficient") {
    ctx.status = 409;
    ctx.body = { error: `You need ${result.missing} more Kalos` };
    return;
  }

  ctx.status = 201;
  ctx.body = await badgeState(ctx.state.userId);
});

badgesRouter.put("/me/featured-badge", requireAuth, async (ctx) => {
  const parsed = featuredBadgeSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: "Badge must be a badge id or null" };
    return;
  }

  const { badgeId } = parsed.data;
  if (badgeId !== null && !BADGES.some((entry) => entry.id === badgeId)) {
    ctx.status = 404;
    ctx.body = { error: "Badge not found" };
    return;
  }

  if ((await setFeaturedBadge(ctx.state.userId, badgeId)) === "not-owned") {
    ctx.status = 409;
    ctx.body = { error: "You can only show a badge you own" };
    return;
  }
  ctx.body = await badgeState(ctx.state.userId);
});
