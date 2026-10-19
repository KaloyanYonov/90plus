import type { Transaction } from "kysely";
import { db, type Database } from "../db.js";

function group(rows: Array<{ owner_id: number; public_id: string }>) {
  const images = new Map<number, string[]>();
  for (const row of rows) {
    const existing = images.get(row.owner_id);
    if (existing) {
      existing.push(row.public_id);
    } else {
      images.set(row.owner_id, [row.public_id]);
    }
  }
  return images;
}

export function insertPostImages(
  trx: Transaction<Database>,
  postId: number,
  publicIds: string[],
) {
  return trx
    .insertInto("post_images")
    .values(
      publicIds.map((publicId, position) => ({
        post_id: postId,
        public_id: publicId,
        position,
      })),
    )
    .execute();
}

export function insertCommentImages(
  trx: Transaction<Database>,
  commentId: number,
  publicIds: string[],
) {
  return trx
    .insertInto("comment_images")
    .values(
      publicIds.map((publicId, position) => ({
        comment_id: commentId,
        public_id: publicId,
        position,
      })),
    )
    .execute();
}

export async function findPostImages(postIds: number[]) {
  if (postIds.length === 0) return new Map<number, string[]>();

  const rows = await db
    .selectFrom("post_images")
    .select(["post_id as owner_id", "public_id"])
    .where("post_id", "in", postIds)
    .orderBy("position")
    .execute();

  return group(rows);
}

export async function findCommentImages(commentIds: number[]) {
  if (commentIds.length === 0) return new Map<number, string[]>();

  const rows = await db
    .selectFrom("comment_images")
    .select(["comment_id as owner_id", "public_id"])
    .where("comment_id", "in", commentIds)
    .orderBy("position")
    .execute();

  return group(rows);
}
