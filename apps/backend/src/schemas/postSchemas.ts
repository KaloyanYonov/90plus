import { z } from "zod";

export const POST_MAX_LENGTH = 500;
export const POST_MAX_TEAM_TAGS = 5;
export const FEED_DEFAULT_LIMIT = 20;
export const FEED_MAX_LIMIT = 50;

const INVALID_CURSOR = "Cursor is not valid";
const INVALID_LIMIT = `Limit must be between 1 and ${FEED_MAX_LIMIT}`;

export const createPostSchema = z
  .object({
    content: z
      .string("Post content is required")
      .trim()
      .min(1, "Post content is required")
      .max(
        POST_MAX_LENGTH,
        `Post must be at most ${POST_MAX_LENGTH} characters`,
      ),
    teamIds: z
      .array(
        z.number().int().positive("Team id must be a positive integer"),
        "Team ids must be an array",
      )
      .max(
        POST_MAX_TEAM_TAGS,
        `A post can tag at most ${POST_MAX_TEAM_TAGS} teams`,
      )
      .transform((teamIds) => [...new Set(teamIds)])
      .default([]),
  })
  .strict();

export const feedQuerySchema = z
  .object({
    cursor: z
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
      .optional(),
    limit: z.coerce
      .number(INVALID_LIMIT)
      .int(INVALID_LIMIT)
      .min(1, INVALID_LIMIT)
      .max(FEED_MAX_LIMIT, INVALID_LIMIT)
      .default(FEED_DEFAULT_LIMIT),
  })
  .strip();

export function encodeFeedCursor(post: { created_at: Date; id: number }) {
  return `${post.created_at.getTime()}_${post.id}`;
}
