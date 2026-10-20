import type { IncomingMessage } from "node:http";

const SIGNATURES = [
  { format: "jpg", bytes: [0xff, 0xd8, 0xff] },
  { format: "png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
] as const;

export function detectImageFormat(file: Uint8Array) {
  for (const { format, bytes } of SIGNATURES) {
    if (bytes.every((byte, index) => file[index] === byte)) return format;
  }

  const riff = Buffer.from(file.subarray(0, 12)).toString("latin1");
  if (riff.startsWith("RIFF") && riff.slice(8, 12) === "WEBP") return "webp";

  return null;
}

type UploadBody =
  | { status: "ok"; file: Buffer<ArrayBuffer> }
  | { status: "too-large" }
  | { status: "empty" };

export function readUploadBody(req: IncomingMessage, maxBytes: number) {
  return new Promise<UploadBody>((resolve, reject) => {
    const declared = Number(req.headers["content-length"]);
    let chunks: Buffer[] = [];
    let size = 0;
    let settled = Number.isFinite(declared) && declared > maxBytes;
    if (settled) resolve({ status: "too-large" });

    req.on("data", (chunk: Buffer) => {
      if (settled) return;
      size += chunk.length;
      if (size > maxBytes) {
        settled = true;
        chunks = [];
        resolve({ status: "too-large" });
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (settled) return;
      settled = true;
      const file = Buffer.concat(chunks);
      resolve(file.length === 0 ? { status: "empty" } : { status: "ok", file });
    });

    req.on("error", (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    });
  });
}
