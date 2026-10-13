import { z } from "zod";

const INVALID_USER_ID = "User id must be a positive integer";

export const userIdParamsSchema = z.object({
  id: z
    .string(INVALID_USER_ID)
    .regex(/^[1-9]\d*$/, INVALID_USER_ID)
    .transform(Number)
    .refine(Number.isSafeInteger, INVALID_USER_ID),
});
