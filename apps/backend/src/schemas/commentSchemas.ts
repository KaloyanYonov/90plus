import { z } from "zod";
import { MAX_ATTACHMENTS } from "../constants/images.js";
import { cursorSchema, limitSchema } from "./cursor.js";
import { attachmentsSchema } from "./images.js";

export const COMMENT_MAX_LENGTH = 500;
export const COMMENTS_DEFAULT_LIMIT = 20;
export const COMMENTS_MAX_LIMIT = 50;
export const REPLIES_DEFAULT_LIMIT = 10;
export const REPLIES_MAX_LIMIT = 50;

export const createCommentSchema = z
  .object({
    content: z
      .string("Comment content is required")
      .trim()
      .max(
        COMMENT_MAX_LENGTH,
        `Comment must be at most ${COMMENT_MAX_LENGTH} characters`,
      ),
    parentId: z
      .number("Parent id must be a positive integer")
      .int("Parent id must be a positive integer")
      .positive("Parent id must be a positive integer")
      .nullable()
      .default(null),
    images: attachmentsSchema(
      `A comment can have at most ${MAX_ATTACHMENTS} images`,
    ),
  })
  .strict()
  .refine(
    (comment) => comment.content.length > 0 || comment.images.length > 0,
    { message: "Comment content is required" },
  );

export const commentsQuerySchema = z
  .object({
    cursor: cursorSchema,
    limit: limitSchema(COMMENTS_MAX_LIMIT, COMMENTS_DEFAULT_LIMIT),
  })
  .strip();

export const repliesQuerySchema = z
  .object({
    cursor: cursorSchema,
    limit: limitSchema(REPLIES_MAX_LIMIT, REPLIES_DEFAULT_LIMIT),
  })
  .strip();
