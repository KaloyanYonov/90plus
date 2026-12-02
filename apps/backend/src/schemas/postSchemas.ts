import { z } from "zod";
import { MAX_ATTACHMENTS } from "../constants/images.js";
import { cursorSchema, limitSchema } from "./cursor.js";
import { attachmentsSchema } from "./images.js";
import { userIdParamsSchema } from "./userSchemas.js";

export const POST_MAX_LENGTH = 500;
export const POST_MAX_TEAM_TAGS = 5;
export const FEED_DEFAULT_LIMIT = 20;
export const FEED_MAX_LIMIT = 50;

const contentSchema = z
  .string("Post content is required")
  .trim()
  .max(POST_MAX_LENGTH, `Post must be at most ${POST_MAX_LENGTH} characters`);

const teamIdsSchema = z
  .array(
    z.number().int().positive("Team id must be a positive integer"),
    "Team ids must be an array",
  )
  .max(POST_MAX_TEAM_TAGS, `A post can tag at most ${POST_MAX_TEAM_TAGS} teams`)
  .transform((teamIds) => [...new Set(teamIds)])
  .default([]);

export const updatePostSchema = z
  .object({
    content: contentSchema,
    teamIds: teamIdsSchema,
  })
  .strict();

export const createPostSchema = z
  .object({
    content: contentSchema,
    teamIds: teamIdsSchema,
    images: attachmentsSchema(
      `A post can have at most ${MAX_ATTACHMENTS} images`,
    ),
  })
  .strict()
  .refine((post) => post.content.length > 0 || post.images.length > 0, {
    message: "Post content is required",
  });

export const feedQuerySchema = z
  .object({
    cursor: cursorSchema,
    limit: limitSchema(FEED_MAX_LIMIT, FEED_DEFAULT_LIMIT),
  })
  .strip();

export const userFeedQuerySchema = feedQuerySchema.extend(
  userIdParamsSchema.shape,
);
