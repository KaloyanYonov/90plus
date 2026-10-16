import { z } from "zod";
import { REACTION_TYPES } from "../constants/reactions.js";
import { cursorSchema, limitSchema } from "./cursor.js";

export const REACTORS_DEFAULT_LIMIT = 20;
export const REACTORS_MAX_LIMIT = 50;

const TYPE_MESSAGE = "Reaction type must be like or dislike";

export const reactionSchema = z
  .object({
    type: z.enum(REACTION_TYPES, TYPE_MESSAGE),
  })
  .strict();

export const reactorsQuerySchema = z
  .object({
    type: z.enum(REACTION_TYPES, TYPE_MESSAGE),
    cursor: cursorSchema,
    limit: limitSchema(REACTORS_MAX_LIMIT, REACTORS_DEFAULT_LIMIT),
  })
  .strip();
