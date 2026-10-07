import "../env.js";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import bcrypt from "bcryptjs";
import knex, { type Knex } from "knex";
import pg from "pg";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { db as database } from "../db.js";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set to run PostgreSQL integration tests`);
  }
  return value;
}

const databaseName = `90plus_test_${randomUUID().replaceAll("-", "")}`;
const connection = {
  host: requiredEnv("POSTGRES_HOST"),
  port: Number(requiredEnv("POSTGRES_PORT")),
  user: requiredEnv("POSTGRES_USER"),
  password: requiredEnv("POSTGRES_PASSWORD"),
  database: requiredEnv("POSTGRES_DB"),
};
const admin = new pg.Pool({ ...connection, connectionTimeoutMillis: 5000 });
let databaseCreated = false;
let migrations: Knex | undefined;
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
  await admin.query(`CREATE DATABASE "${databaseName}"`);
  databaseCreated = true;
  migrations = knex({
    client: "pg",
    connection: { ...connection, database: databaseName },
  });
  await migrations.migrate.latest({
    directory: fileURLToPath(new URL("../../migrations", import.meta.url)),
    loadExtensions: [".mjs"],
  });

  vi.stubEnv("POSTGRES_DB", databaseName);
  const { app } = await import("../app.js");
  db = (await import("../db.js")).db;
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
    await db?.destroy();
    await migrations?.destroy();
  } finally {
    try {
      if (databaseCreated) {
        await admin.query(`DROP DATABASE "${databaseName}"`);
      }
    } finally {
      await admin.end();
      vi.unstubAllEnvs();
    }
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

  it("detects an existing mixed-case username stored before normalization", async () => {
    await db!
      .insertInto("users")
      .values({
        email: valid.email,
        username: "KaLo",
        password_hash: await bcrypt.hash(valid.password, 10),
      })
      .execute();
    const response = await register({
      ...valid,
      email: "different@example.com",
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Username already taken" });
    expect(await db!.selectFrom("users").selectAll().execute()).toHaveLength(1);
  });
});
