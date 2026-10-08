import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import { createTestDatabase } from "../test/database.js";

let testDatabase: Awaited<ReturnType<typeof createTestDatabase>>;
let users: typeof import("./users.js");

const user = {
  email: "kalo@example.com",
  username: "kalo",
  passwordHash: "already-hashed-password",
};

beforeAll(async () => {
  testDatabase = await createTestDatabase();
  users = await import("./users.js");
}, 30000);

beforeEach(async () => {
  await testDatabase.db.deleteFrom("users").execute();
});

afterAll(async () => {
  await testDatabase?.cleanup();
});

describe("createUser", () => {
  it("persists the supplied user and returns only public fields", async () => {
    const created = await users.createUser(user);
    expect(created).toEqual({
      id: expect.any(Number),
      email: user.email,
      username: user.username,
    });

    const stored = await testDatabase.db
      .selectFrom("users")
      .selectAll()
      .where("id", "=", created.id)
      .executeTakeFirstOrThrow();
    expect(stored).toEqual({
      ...created,
      password_hash: user.passwordHash,
      created_at: expect.any(Date),
    });
  });

  it("creates distinct users with different IDs", async () => {
    const first = await users.createUser(user);
    const second = await users.createUser({
      ...user,
      email: "second@example.com",
      username: "second",
    });
    expect(second.id).not.toBe(first.id);
    expect(
      await testDatabase.db.selectFrom("users").selectAll().execute(),
    ).toHaveLength(2);
  });

  it.each([
    ["email", { ...user, username: "different" }],
    ["username", { ...user, email: "different@example.com" }],
    [
      "case-insensitive username",
      {
        ...user,
        email: "different@example.com",
        username: "KaLo",
      },
    ],
  ])(
    "propagates the database error for a duplicate %s",
    async (_field, duplicate) => {
      await users.createUser(user);
      await expect(users.createUser(duplicate)).rejects.toMatchObject({
        code: "23505",
      });
      expect(
        await testDatabase.db.selectFrom("users").selectAll().execute(),
      ).toHaveLength(1);
    },
  );
});

describe("findUserByEmail", () => {
  it("returns the full row matching the email, not another user", async () => {
    const target = await users.createUser(user);
    await users.createUser({
      ...user,
      email: "second@example.com",
      username: "second",
    });
    expect(await users.findUserByEmail(user.email)).toEqual({
      ...target,
      password_hash: user.passwordHash,
      created_at: expect.any(Date),
    });
  });

  it("returns undefined when the email does not exist", async () => {
    await users.createUser(user);
    expect(await users.findUserByEmail("missing@example.com")).toBeUndefined();
  });

  it("uses an exact match and expects the caller to normalize the email", async () => {
    await users.createUser(user);
    expect(await users.findUserByEmail("KALO@EXAMPLE.COM")).toBeUndefined();
  });
});

describe("findUserByUsername", () => {
  it("returns the full row matching the username, not another user", async () => {
    const target = await users.createUser(user);
    await users.createUser({
      ...user,
      email: "second@example.com",
      username: "second",
    });
    expect(await users.findUserByUsername(user.username)).toEqual({
      ...target,
      password_hash: user.passwordHash,
      created_at: expect.any(Date),
    });
  });

  it("returns undefined when the username does not exist", async () => {
    await users.createUser(user);
    expect(await users.findUserByUsername("missing")).toBeUndefined();
  });

  it("uses an exact match and expects the caller to normalize the username", async () => {
    await users.createUser(user);
    expect(await users.findUserByUsername("KaLo")).toBeUndefined();
  });
});
