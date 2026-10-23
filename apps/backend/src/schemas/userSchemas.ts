import { z } from "zod";
import { limitSchema, textCursorSchema } from "./cursor.js";

const INVALID_USER_ID = "User id must be a positive integer";

export const USER_SEARCH_MIN_LENGTH = 2;
export const USER_SEARCH_MAX_LENGTH = 50;
export const USER_SEARCH_DEFAULT_LIMIT = 20;
export const USER_SEARCH_MAX_LIMIT = 50;

export const userSearchQuerySchema = z
  .object({
    q: z
      .string("Search query is required")
      .trim()
      .min(
        USER_SEARCH_MIN_LENGTH,
        `Search query must be at least ${USER_SEARCH_MIN_LENGTH} characters`,
      )
      .max(
        USER_SEARCH_MAX_LENGTH,
        `Search query must be at most ${USER_SEARCH_MAX_LENGTH} characters`,
      ),
    cursor: textCursorSchema,
    limit: limitSchema(USER_SEARCH_MAX_LIMIT, USER_SEARCH_DEFAULT_LIMIT),
  })
  .strip();

export const userIdParamsSchema = z.object({
  id: z
    .string(INVALID_USER_ID)
    .regex(/^[1-9]\d*$/, INVALID_USER_ID)
    .transform(Number)
    .refine(Number.isSafeInteger, INVALID_USER_ID),
});

const optionalProfileText = (max: number) =>
  z.string().trim().min(1).max(max).nullable().optional();

const uploadedImageUrl = z
  .string()
  .trim()
  .url()
  .refine((url) => /^https:\/\//i.test(url))
  .nullable()
  .optional();

export const updateProfileSchema = z
  .object({
    firstName: optionalProfileText(50),
    lastName: optionalProfileText(50),
    bio: z.string().trim().max(500).nullable().optional(),
    profilePictureUrl: uploadedImageUrl,
    coverPictureUrl: uploadedImageUrl,
    favoriteTeamId: z.number().int().positive().nullable().optional(),
    onboardingCompleted: z.literal(true).optional(),
  })
  .strict()
  .refine((profile) => Object.keys(profile).length > 0, {
    message: "At least one profile field is required",
  });
