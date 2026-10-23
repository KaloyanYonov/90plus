import "../env.js";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import knex, { type Knex } from "knex";
import pg from "pg";
import type { db as database } from "../db.js";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set to run PostgreSQL integration tests`);
  }
  return value;
}

export async function createTestDatabase() {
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
  const originalDatabase = process.env.POSTGRES_DB;

  async function cleanup() {
    try {
      try {
        await db?.destroy();
      } finally {
        await migrations?.destroy();
      }
    } finally {
      try {
        if (databaseCreated) {
          await admin.query(`DROP DATABASE "${databaseName}"`);
        }
      } finally {
        await admin.end();
        if (originalDatabase === undefined) {
          delete process.env.POSTGRES_DB;
        } else {
          process.env.POSTGRES_DB = originalDatabase;
        }
      }
    }
  }

  try {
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

    process.env.POSTGRES_DB = databaseName;
    db = (await import("../db.js")).db;
    return { db, migrations, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
