import Router from "@koa/router";
import type { Context } from "koa";
import {
  MAX_IMAGE_BYTES,
  PROFILE_IMAGES,
  attachmentPublicId,
  isAttachmentPublicId,
  profileImagePublicId,
  type UploadKind,
} from "../constants/images.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { uploadImage } from "../services/cloudinary.js";
import { detectImageFormat, readUploadBody } from "../utils/images.js";

export const imagesRouter = new Router();

export function ownsImages(ctx: Context, publicIds: string[]) {
  if (publicIds.every((id) => isAttachmentPublicId(id, ctx.state.userId))) {
    return true;
  }
  ctx.status = 400;
  ctx.body = { error: "Images must be ones you uploaded" };
  return false;
}

async function upload(ctx: Context, kind: UploadKind, publicId: string) {
  const maxBytes = MAX_IMAGE_BYTES[kind];
  const body = await readUploadBody(ctx.req, maxBytes);

  if (body.status === "too-large") {
    ctx.status = 413;
    ctx.body = {
      error: `Image must be smaller than ${maxBytes / 1024 / 1024}MB`,
    };
    return;
  }
  if (body.status === "empty") {
    ctx.status = 400;
    ctx.body = { error: "No image was uploaded" };
    return;
  }
  if (!detectImageFormat(body.file)) {
    ctx.status = 400;
    ctx.body = { error: "Image must be a JPEG, PNG or WebP file" };
    return;
  }

  try {
    const url = await uploadImage(publicId, body.file);
    ctx.body = { url, publicId };
  } catch (error) {
    ctx.app.emit("error", error, ctx);
    ctx.status = 502;
    ctx.body = { error: "Could not store the image. Please try again." };
  }
}

for (const image of PROFILE_IMAGES) {
  imagesRouter.post(`/images/${image}`, requireAuth, (ctx) =>
    upload(ctx, image, profileImagePublicId(image, ctx.state.userId)),
  );
}

imagesRouter.post("/images/attachment", requireAuth, (ctx) =>
  upload(ctx, "attachment", attachmentPublicId(ctx.state.userId)),
);
