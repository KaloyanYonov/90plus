import { z } from "zod";
import {
  NOTIFICATIONS_DEFAULT_LIMIT,
  NOTIFICATIONS_MAX_LIMIT,
} from "../constants/notifications.js";
import { cursorSchema, limitSchema } from "./cursor.js";

export const notificationsQuerySchema = z
  .object({
    cursor: cursorSchema,
    limit: limitSchema(NOTIFICATIONS_MAX_LIMIT, NOTIFICATIONS_DEFAULT_LIMIT),
  })
  .strip();
