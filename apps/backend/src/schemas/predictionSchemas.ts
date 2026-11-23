import { z } from "zod";
import { MAX_PREDICTED_GOALS } from "../constants/predictions.js";

const GOALS_MESSAGE = `Goals must be a whole number from 0 to ${MAX_PREDICTED_GOALS}`;

const goalsSchema = z
  .number(GOALS_MESSAGE)
  .int(GOALS_MESSAGE)
  .min(0, GOALS_MESSAGE)
  .max(MAX_PREDICTED_GOALS, GOALS_MESSAGE);

export const predictionSchema = z
  .object({
    home: goalsSchema,
    away: goalsSchema,
  })
  .strict();
