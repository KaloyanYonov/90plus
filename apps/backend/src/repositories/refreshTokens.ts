import { db } from "../db.js";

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
