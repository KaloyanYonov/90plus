import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Selectable } from "kysely";
import type { UsersTable } from "../db.js";

type User = Selectable<UsersTable>;
type PublicUser = Pick<User, "id" | "email" | "username">;

const executeTakeFirst = jest.fn<() => Promise<User | undefined>>();
const where = jest.fn().mockReturnValue({ executeTakeFirst });
const selectAll = jest.fn().mockReturnValue({ where });
const select = jest.fn().mockReturnValue({ where });
const selectFrom = jest.fn().mockReturnValue({ selectAll, select });

const executeTakeFirstOrThrow = jest.fn<() => Promise<PublicUser>>();
const returning = jest.fn().mockReturnValue({ executeTakeFirstOrThrow });
const values = jest.fn().mockReturnValue({ returning });
const insertInto = jest.fn().mockReturnValue({ values });

jest.unstable_mockModule("../db.js", () => ({
  db: { selectFrom, insertInto },
}));

const { createUser, findUserByEmail, findUserByUsername, findUserById } =
  await import("./users.js");

const storedUser: User = {
  id: 1,
  email: "kalo@example.com",
  username: "kalo",
  password_hash: "already-hashed-password",
  first_name: null,
  last_name: null,
  bio: null,
  favorite_team_id: null,
  profile_picture_url: null,
  cover_picture_url: null,
  onboarding_completed: false,
  featured_badge_id: null,
  created_at: new Date("2026-10-08T00:00:00Z"),
};

beforeEach(() => {
  jest.clearAllMocks();
  executeTakeFirst.mockReset();
  executeTakeFirstOrThrow.mockReset();
});

describe.each(["email", "username"] as const)("find user by %s", (column) => {
  const findUser = column === "email" ? findUserByEmail : findUserByUsername;

  it("queries users with an exact match and returns the full result", async () => {
    executeTakeFirst.mockResolvedValue(storedUser);

    expect(await findUser(storedUser[column])).toBe(storedUser);
    expect(selectFrom).toHaveBeenCalledTimes(1);
    expect(selectFrom).toHaveBeenCalledWith("users");
    expect(selectAll).toHaveBeenCalledTimes(1);
    expect(selectAll).toHaveBeenCalledWith();
    expect(where).toHaveBeenCalledTimes(1);
    expect(where).toHaveBeenCalledWith(column, "=", storedUser[column]);
    expect(executeTakeFirst).toHaveBeenCalledTimes(1);
    expect(executeTakeFirst).toHaveBeenCalledWith();
    expect(insertInto).not.toHaveBeenCalled();
  });

  it("returns undefined when no user is found", async () => {
    executeTakeFirst.mockResolvedValue(undefined);

    expect(await findUser("missing")).toBeUndefined();
    expect(where).toHaveBeenCalledWith(column, "=", "missing");
  });

  it("passes input unchanged instead of normalizing it", async () => {
    executeTakeFirst.mockResolvedValue(undefined);
    const input = column === "email" ? " KALO@EXAMPLE.COM " : " KaLo ";

    await findUser(input);

    expect(where).toHaveBeenCalledTimes(1);
    expect(where).toHaveBeenCalledWith(column, "=", input);
  });

  it("propagates database errors", async () => {
    const error = new Error("Database unavailable");
    executeTakeFirst.mockRejectedValue(error);

    await expect(findUser(storedUser[column])).rejects.toBe(error);
  });
});

describe("createUser", () => {
  const input = {
    email: storedUser.email,
    username: storedUser.username,
    passwordHash: storedUser.password_hash,
  };

  it("maps the password hash column and returns the public result", async () => {
    const publicUser: PublicUser = {
      id: storedUser.id,
      email: storedUser.email,
      username: storedUser.username,
    };
    executeTakeFirstOrThrow.mockResolvedValue(publicUser);

    expect(await createUser(input)).toBe(publicUser);
    expect(insertInto).toHaveBeenCalledTimes(1);
    expect(insertInto).toHaveBeenCalledWith("users");
    expect(values).toHaveBeenCalledTimes(1);
    expect(values).toHaveBeenCalledWith({
      email: input.email,
      username: input.username,
      password_hash: input.passwordHash,
    });

    expect(returning).toHaveBeenCalledTimes(1);
    expect(returning).toHaveBeenCalledWith(["id", "email", "username"]);
    expect(executeTakeFirstOrThrow).toHaveBeenCalledTimes(1);
    expect(executeTakeFirstOrThrow).toHaveBeenCalledWith();
    expect(selectFrom).not.toHaveBeenCalled();
  });

  it("passes supplied values unchanged", async () => {
    executeTakeFirstOrThrow.mockResolvedValue({
      id: storedUser.id,
      email: " KALO@EXAMPLE.COM ",
      username: " KaLo ",
    });
    await createUser({
      ...input,
      email: " KALO@EXAMPLE.COM ",
      username: " KaLo ",
    });

    expect(values).toHaveBeenCalledTimes(1);
    expect(values).toHaveBeenCalledWith({
      email: " KALO@EXAMPLE.COM ",
      username: " KaLo ",
      password_hash: input.passwordHash,
    });
  });

  it("propagates insert errors, including uniqueness violations", async () => {
    const error = Object.assign(new Error("Duplicate email"), {
      code: "23505",
    });
    executeTakeFirstOrThrow.mockRejectedValue(error);

    await expect(createUser(input)).rejects.toBe(error);
  });
});

describe("findUserById", () => {
  it("selects only public fields and queries the user ID", async () => {
    executeTakeFirst.mockResolvedValue(storedUser);
    expect(await findUserById(1)).toBe(storedUser);
    expect(selectFrom).toHaveBeenCalledWith("users");
    expect(select).toHaveBeenCalledWith([
      "id",
      "email",
      "username",
      "onboarding_completed as onboardingCompleted",
    ]);
    expect(where).toHaveBeenCalledWith("id", "=", 1);
  });

  it("returns undefined for a missing user", async () => {
    expect(await findUserById(999)).toBeUndefined();
  });

  it("propagates database errors", async () => {
    const error = new Error("Database unavailable");
    executeTakeFirst.mockRejectedValue(error);
    await expect(findUserById(1)).rejects.toBe(error);
  });
});
