import { db } from "../db.js";

export function findValidRefreshToken(tokenHash: string) {
  return db
    .selectFrom("refresh_tokens")
    .select("user_id")
    .where("token_hash", "=", tokenHash)
    .where("revoked", "=", false)
    .where("valid_until", ">", new Date())
    .executeTakeFirst();
}

export function saveRefreshToken(
  userId: number,
  tokenHash: string,
  validUntil: Date,
) {
  return db
    .insertInto("refresh_tokens")
    .values({ user_id: userId, token_hash: tokenHash, valid_until: validUntil })
    .execute();
}

export function revokeRefreshToken(tokenHash: string) {
  return db
    .updateTable("refresh_tokens")
    .set({ revoked: true })
    .where("token_hash", "=", tokenHash)
    .execute();
}
