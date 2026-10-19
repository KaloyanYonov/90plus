import { randomUUID } from "node:crypto";

export const PROFILE_IMAGES = ["avatar", "cover"] as const;

export type ProfileImage = (typeof PROFILE_IMAGES)[number];

export type UploadKind = ProfileImage | "attachment";

export const MAX_ATTACHMENTS = 4;

export const MAX_IMAGE_BYTES: Record<UploadKind, number> = {
  avatar: 5 * 1024 * 1024,
  cover: 8 * 1024 * 1024,
  attachment: 8 * 1024 * 1024,
};

export function attachmentPublicId(userId: number) {
  return `90plus/attachments/${userId}/${randomUUID()}`;
}

export function isAttachmentPublicId(publicId: string, userId: number) {
  return new RegExp(`^90plus/attachments/${userId}/[0-9a-f-]{36}$`).test(
    publicId,
  );
}

export function imageUrl(publicId: string) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  return `https://res.cloudinary.com/${cloudName}/image/upload/${publicId}`;
}

export function profileImagePublicId(image: ProfileImage, userId: number) {
  return `90plus/${image}s/${userId}`;
}

export function isProfileImageUrl(
  url: string,
  image: ProfileImage,
  userId: number,
) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const prefix = `https://res.cloudinary.com/${cloudName}/image/upload/`;
  if (!cloudName || !url.startsWith(prefix)) return false;

  const publicId = url
    .slice(prefix.length)
    .replace(/^v\d+\//, "")
    .replace(/\.[a-z0-9]+$/i, "");
  return publicId === profileImagePublicId(image, userId);
}
