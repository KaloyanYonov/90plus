import { afterAll, beforeAll, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";
import { fileURLToPath } from "node:url";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
const name = "20261022140000_add_onboarding_completed.mjs";
const migrationConfig = {
  name,
  directory: fileURLToPath(new URL("../../migrations", import.meta.url)),
  loadExtensions: [".mjs"],
};

beforeAll(async () => {
  database = await createTestDatabase();
}, 30000);

afterAll(async () => {
  await database?.cleanup();
});

it("marks existing accounts complete while leaving new accounts pending", async () => {
  await database.migrations.migrate.down(migrationConfig);
  const existing = await database.db
    .insertInto("users")
    .values({
      email: "existing@example.com",
      username: "existing",
      password_hash: "test",
    })
    .returning("id")
    .executeTakeFirstOrThrow();

  await database.migrations.migrate.up(migrationConfig);

  const oldUser = await database.db
    .selectFrom("users")
    .select("onboarding_completed")
    .where("id", "=", existing.id)
    .executeTakeFirstOrThrow();
  expect(oldUser.onboarding_completed).toBe(true);

  const newUser = await database.db
    .insertInto("users")
    .values({
      email: "new@example.com",
      username: "new",
      password_hash: "test",
    })
    .returning("onboarding_completed")
    .executeTakeFirstOrThrow();
  expect(newUser.onboarding_completed).toBe(false);
});
