import { createHash } from "node:crypto";

const API_URL = "https://api.cloudinary.com/v1_1";

export const ALLOWED_IMAGE_FORMATS = ["jpg", "png", "webp"] as const;

function credentials() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET must be set to upload images",
    );
  }
  return { cloudName, apiKey, apiSecret };
}

function sign(params: Record<string, string>, apiSecret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1")
    .update(payload + apiSecret)
    .digest("hex");
}

function timestamp() {
  return String(Math.floor(Date.now() / 1000));
}

async function call(
  endpoint: "upload" | "destroy",
  params: Record<string, string>,
  file?: Buffer<ArrayBuffer>,
) {
  const { cloudName, apiKey, apiSecret } = credentials();
  const form = new FormData();
  for (const [name, value] of Object.entries(params)) {
    form.append(name, value);
  }
  form.append("api_key", apiKey);
  form.append("signature", sign(params, apiSecret));
  if (file) form.append("file", new Blob([file]), "upload");

  const response = await fetch(`${API_URL}/${cloudName}/image/${endpoint}`, {
    method: "POST",
    body: form,
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const reason = (body as { error?: { message?: string } } | null)?.error
      ?.message;
    throw new Error(
      `Cloudinary returned ${response.status} for ${endpoint}${reason ? `: ${reason}` : ""}`,
    );
  }
  return body;
}

export async function uploadImage(publicId: string, file: Buffer<ArrayBuffer>) {
  const body = (await call(
    "upload",
    {
      allowed_formats: ALLOWED_IMAGE_FORMATS.join(","),
      invalidate: "true",
      overwrite: "true",
      public_id: publicId,
      timestamp: timestamp(),
    },
    file,
  )) as { secure_url?: unknown };

  if (typeof body?.secure_url !== "string") {
    throw new Error("Cloudinary upload did not return a secure_url");
  }
  return body.secure_url;
}

export async function deleteImage(publicId: string) {
  await call("destroy", {
    invalidate: "true",
    public_id: publicId,
    timestamp: timestamp(),
  });
}
