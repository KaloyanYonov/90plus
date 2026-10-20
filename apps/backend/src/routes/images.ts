import Router from "@koa/router";
import type { Context } from "koa";
import {
  MAX_IMAGE_BYTES,
  PROFILE_IMAGES,
  attachmentPublicId,
  isAttachmentUrl,
  profileImagePublicId,
  publicIdFromUrl,
  type UploadKind,
} from "../constants/images.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { deleteImage, uploadImage } from "../services/cloudinary.js";
import { detectImageFormat, readUploadBody } from "../utils/images.js";

export const imagesRouter = new Router();

export function ownsImages(ctx: Context, urls: string[]) {
  if (urls.every((url) => isAttachmentUrl(url, ctx.state.userId))) {
    return true;
  }
  ctx.status = 400;
  ctx.body = { error: "Images must be ones you uploaded" };
  return false;
}

export async function discardImages(ctx: Context, urls: string[]) {
  try {
    for (const url of urls) {
      const publicId = publicIdFromUrl(url);
      if (publicId) await deleteImage(publicId);
    }
    return true;
  } catch (error) {
    ctx.app.emit("error", error, ctx);
    ctx.status = 502;
    ctx.body = { error: "Could not remove the images. Please try again." };
    return false;
  }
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
