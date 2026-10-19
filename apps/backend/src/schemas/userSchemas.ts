import { z } from "zod";

const INVALID_USER_ID = "User id must be a positive integer";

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
  })
  .strict()
  .refine((profile) => Object.keys(profile).length > 0, {
    message: "At least one profile field is required",
  });
