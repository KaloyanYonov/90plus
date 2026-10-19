const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_ATTACHMENTS = 4;

const MAX_MEGABYTES = {
  avatar: 5,
  cover: 8,
  attachment: 8,
};

export type ImageKind = keyof typeof MAX_MEGABYTES;

export function imageError(kind: ImageKind, file: File) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return "Pick a JPEG, PNG or WebP image.";
  }
  if (file.size > MAX_MEGABYTES[kind] * 1024 * 1024) {
    return `Pick an image smaller than ${MAX_MEGABYTES[kind]}MB.`;
  }
  return "";
}

export async function uploadImage(
  kind: ImageKind,
  file: File,
): Promise<{ url: string; publicId: string }> {
  const response = await fetch(`${API_URL}/images/${kind}`, {
    method: "POST",
    headers: { "Content-Type": file.type },
    credentials: "include",
    body: file,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not upload your image");
  }
  return await response.json();
}

export function uploadAttachments(files: File[]): Promise<string[]> {
  return Promise.all(
    files.map((file) =>
      uploadImage("attachment", file).then((image) => image.publicId),
    ),
  );
}
