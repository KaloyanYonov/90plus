import { z } from "zod";

const INVALID_CURSOR = "Cursor is not valid";

export const cursorSchema = z
  .string(INVALID_CURSOR)
  .regex(/^\d+_[1-9]\d*$/, INVALID_CURSOR)
  .transform((cursor) => {
    const [createdAt, id] = cursor.split("_");
    return { createdAt: new Date(Number(createdAt)), id: Number(id) };
  })
  .refine(
    ({ createdAt, id }) =>
      !Number.isNaN(createdAt.getTime()) && Number.isSafeInteger(id),
    INVALID_CURSOR,
  )
  .optional();


export const textCursorSchema = z
  .string(INVALID_CURSOR)
  .regex(/^[A-Za-z0-9_-]+\.[1-9]\d*$/, INVALID_CURSOR)
  .transform((cursor) => {
    const [text, id] = cursor.split(".");
    return {
      text: Buffer.from(text!, "base64url").toString("utf8"),
      id: Number(id),
    };
  })
  .refine(({ id }) => Number.isSafeInteger(id), INVALID_CURSOR)
  .optional();

export function limitSchema(max: number, fallback: number) {
  const message = `Limit must be between 1 and ${max}`;
  return z.coerce
    .number(message)
    .int(message)
    .min(1, message)
    .max(max, message)
    .default(fallback);
}

export function encodeCursor(row: { created_at: Date; id: number }) {
  return `${row.created_at.getTime()}_${row.id}`;
}

export function encodeTextCursor(text: string, id: number) {
  return `${Buffer.from(text, "utf8").toString("base64url")}.${id}`;
}
