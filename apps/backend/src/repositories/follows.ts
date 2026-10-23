import { db } from "../db.js";
import { authorColumns, toAuthor } from "./authors.js";

export type FollowDirection = "followers" | "following";

export async function listFollows(
  userId: number,
  direction: FollowDirection,
  { limit, cursor }: { limit: number; cursor?: number | undefined },
) {
  const ownerColumn =
    direction === "followers" ? "follows.following_id" : "follows.follower_id";
  const personColumn =
    direction === "followers" ? "follows.follower_id" : "follows.following_id";
  let query = db
    .selectFrom("follows")
    .innerJoin("users", "users.id", personColumn)
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select(authorColumns)
    .where(ownerColumn, "=", userId);
  if (cursor !== undefined) query = query.where("users.id", ">", cursor);
  const rows = await query
    .orderBy("users.id")
    .limit(limit + 1)
    .execute();
  return {
    users: rows.slice(0, limit).map(toAuthor),
    hasMore: rows.length > limit,
  };
}

export interface FollowSummary {
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
}

export async function followUser(followerId: number, followingId: number) {
  await db
    .insertInto("follows")
    .values({ follower_id: followerId, following_id: followingId })
    .onConflict((oc) => oc.columns(["follower_id", "following_id"]).doNothing())
    .execute();
}

export async function unfollowUser(followerId: number, followingId: number) {
  await db
    .deleteFrom("follows")
    .where("follower_id", "=", followerId)
    .where("following_id", "=", followingId)
    .execute();
}

export async function summarizeFollows(
  userId: number,
  viewerId: number,
): Promise<FollowSummary> {
  const row = await db
    .selectNoFrom((eb) => [
      eb
        .selectFrom("follows")
        .select(eb.fn.countAll<number>().as("count"))
        .where("following_id", "=", userId)
        .as("followerCount"),
      eb
        .selectFrom("follows")
        .select(eb.fn.countAll<number>().as("count"))
        .where("follower_id", "=", userId)
        .as("followingCount"),
      eb
        .exists(
          eb
            .selectFrom("follows")
            .select("follower_id")
            .where("follower_id", "=", viewerId)
            .where("following_id", "=", userId),
        )
        .as("isFollowing"),
    ])
    .executeTakeFirstOrThrow();
  return {
    followerCount: Number(row.followerCount),
    followingCount: Number(row.followingCount),
    isFollowing: Boolean(row.isFollowing),
  };
}
