import { promisify } from "node:util";

export async function startTestServer() {
  const { app } = await import("../app.js");
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("No server port");
  }

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => promisify(server.close.bind(server))(),
  };
}
