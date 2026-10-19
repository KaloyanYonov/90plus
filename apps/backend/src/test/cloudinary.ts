const CLOUD_NAME = "lfjtzmph";

interface CloudinaryCall {
  endpoint: string;
  publicId: string;
}

export function stubCloudinary() {
  process.env.CLOUDINARY_CLOUD_NAME = CLOUD_NAME;
  process.env.CLOUDINARY_API_KEY = "test-key";
  process.env.CLOUDINARY_API_SECRET = "test-secret";

  const realFetch = globalThis.fetch;
  const stub = {
    calls: [] as CloudinaryCall[],
    status: 200,
    url: (publicId: string) =>
      `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/v1/${publicId}.png`,
    reset() {
      stub.calls = [];
      stub.status = 200;
    },
    restore() {
      globalThis.fetch = realFetch;
    },
  };

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const href = String(input);
    if (!href.startsWith("https://api.cloudinary.com/")) {
      return realFetch(input, init);
    }

    const endpoint = href.slice(href.lastIndexOf("/") + 1);
    const publicId = String((init?.body as FormData).get("public_id"));
    stub.calls.push({ endpoint, publicId });

    if (stub.status !== 200) {
      return Response.json(
        { error: { message: "Upload rejected" } },
        { status: stub.status },
      );
    }
    return Response.json(
      endpoint === "upload"
        ? { secure_url: stub.url(publicId) }
        : { result: "ok" },
    );
  }) as typeof fetch;

  return stub;
}

export const png = (bytes = 32) =>
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(bytes),
  ]);
