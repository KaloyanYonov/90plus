import { z } from "zod";
import { MAX_ATTACHMENTS } from "../constants/images.js";

export function attachmentsSchema(tooMany: string) {
  return z
    .array(
      z.string("Images must be an array of urls"),
      "Images must be an array",
    )
    .max(MAX_ATTACHMENTS, tooMany)
    .default([]);
}
