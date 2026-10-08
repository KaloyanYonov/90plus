import type { Server } from "node:http";
import { promisify } from "node:util";
import bcrypt from "bcryptjs";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import type { db as database } from "../db.js";
import { createTestDatabase } from "../test/database.js";

let testDatabase: Awaited<ReturnType<typeof createTestDatabase>> | undefined;
let db: typeof database | undefined;
let server: Server | undefined;
let baseUrl: string;

const valid = {
  email: "kalo@example.com",
  username: "kalo",
  password: "password",
};

async function register(body: unknown) {
  return fetch(`${baseUrl}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  testDatabase = await createTestDatabase();
  db = testDatabase.db;
  const { app } = await import("../app.js");
  const testServer = app.listen(0, "127.0.0.1");
  server = testServer;
  await new Promise<void>((resolve, reject) => {
    testServer.once("listening", resolve);
    testServer.once("error", reject);
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("The integration test server did not bind to a TCP port");
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
}, 30000);

beforeEach(async () => {
  await db!.deleteFrom("users").execute();
});

afterAll(async () => {
  try {
    if (server) {
      await promisify(server.close.bind(server))();
    }
  } finally {
    await testDatabase?.cleanup();
  }
});

describe("POST /register", () => {
  it("returns a user, normalizes the input, and persists a hashed password", async () => {
    const response = await register({
      ...valid,
      email: "  Kalo@Example.COM ",
      username: "  KaLo ",
      confirmPassword: valid.password,
    });

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body).toEqual({
      user: {
        id: expect.any(Number),
        email: valid.email,
        username: valid.username,
      },
    });
    const stored = await db!
      .selectFrom("users")
      .selectAll()
      .executeTakeFirstOrThrow();
    expect(stored.id).toBe(body.user.id);
    expect(stored.email).toBe(valid.email);
    expect(stored.username).toBe(valid.username);
    expect(stored.password_hash).not.toBe(valid.password);
    expect(await bcrypt.compare(valid.password, stored.password_hash)).toBe(
      true,
    );
  });

  it.each([
    [
      "invalid email",
      { ...valid, email: "invalid" },
      "Enter a valid email address",
    ],
    [
      "short username",
      { ...valid, username: "ab" },
      "Username must be at least 3 characters",
    ],
    [
      "long username",
      { ...valid, username: "a".repeat(21) },
      "Username must be at most 20 characters",
    ],
    [
      "short password",
      { ...valid, password: "12345" },
      "Password must be at least 6 characters",
    ],
    ["missing fields", {}, "Email is required"],
  ])("rejects %s without saving a user", async (_name, input, error) => {
    const response = await register(input);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
    expect(await db!.selectFrom("users").selectAll().execute()).toEqual([]);
  });

  it("rejects a missing request body", async () => {
    const response = await fetch(`${baseUrl}/register`, { method: "POST" });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Email is required" });
    expect(await db!.selectFrom("users").selectAll().execute()).toEqual([]);
  });

  it("rejects a duplicate email even with different casing and whitespace", async () => {
    expect((await register(valid)).status).toBe(201);
    const response = await register({
      ...valid,
      email: "  KALO@EXAMPLE.COM ",
      username: "different",
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Email already in use" });
    expect(await db!.selectFrom("users").selectAll().execute()).toHaveLength(1);
  });

  it("rejects a duplicate username even with different casing and whitespace", async () => {
    expect((await register(valid)).status).toBe(201);
    const response = await register({
      ...valid,
      email: "different@example.com",
      username: "  KaLo ",
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Username already taken" });
    expect(await db!.selectFrom("users").selectAll().execute()).toHaveLength(1);
  });
});
