import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";

export const ACCESS_TOKEN_EXPIRES_IN_SECONDS = 15 * 60;
export const REFRESH_TOKEN_EXPIRES_IN_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET must be set");
  return secret;
}

export function signAccessToken(userId: number) {
  return jwt.sign({ userId }, getSecret(), {
    algorithm: "HS256",
    expiresIn: ACCESS_TOKEN_EXPIRES_IN_SECONDS,
  });
}

export function verifyAccessToken(token: string): number {
  const payload = jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
  if (
    typeof payload === "string" ||
    typeof payload.userId !== "number" ||
    !Number.isSafeInteger(payload.userId) ||
    payload.userId <= 0
  ) {
    throw new jwt.JsonWebTokenError("Invalid user ID");
  }
  return payload.userId;
}

export function generateRefreshToken() {
  return randomBytes(40).toString("hex");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
