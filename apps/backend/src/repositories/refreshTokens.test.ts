import { beforeEach, expect, it, jest } from "@jest/globals";

const execute = jest.fn<() => Promise<void>>();
const where = jest.fn().mockReturnValue({ execute });
const set = jest.fn().mockReturnValue({ where });
const updateTable = jest.fn().mockReturnValue({ set });
const values = jest.fn().mockReturnValue({ execute });
const insertInto = jest.fn().mockReturnValue({ values });

jest.unstable_mockModule("../db.js", () => ({
  db: { insertInto, updateTable },
}));
const { saveRefreshToken, revokeRefreshToken } =
  await import("./refreshTokens.js");

beforeEach(() => {
  jest.clearAllMocks();
  execute.mockReset();
});

it("saves the user, token hash, and expiry", async () => {
  const expiry = new Date("2026-10-15T00:00:00Z");
  await saveRefreshToken(1, "hash", expiry);
  expect(insertInto).toHaveBeenCalledWith("refresh_tokens");
  expect(values).toHaveBeenCalledWith({
    user_id: 1,
    token_hash: "hash",
    valid_until: expiry,
  });
  expect(execute).toHaveBeenCalledTimes(1);
});

it("revokes only the matching token hash", async () => {
  await revokeRefreshToken("hash");
  expect(updateTable).toHaveBeenCalledWith("refresh_tokens");
  expect(set).toHaveBeenCalledWith({ revoked: true });
  expect(where).toHaveBeenCalledWith("token_hash", "=", "hash");
  expect(execute).toHaveBeenCalledTimes(1);
});

it("propagates database errors from saving and revoking", async () => {
  const error = new Error("Database unavailable");
  execute.mockRejectedValue(error);
  await expect(saveRefreshToken(1, "hash", new Date())).rejects.toBe(error);
  await expect(revokeRefreshToken("hash")).rejects.toBe(error);
});
