import { beforeEach, expect, it, jest } from "@jest/globals";

const executeTakeFirst = jest.fn<() => Promise<{ id: number } | undefined>>();
const where = jest.fn().mockReturnValue({ executeTakeFirst });
const select = jest.fn().mockReturnValue({ where });
const selectFrom = jest.fn().mockReturnValue({ select });

jest.unstable_mockModule("../db.js", () => ({
  db: { selectFrom },
}));

const { findTeamById } = await import("./teams.js");

beforeEach(() => {
  jest.clearAllMocks();
  executeTakeFirst.mockReset();
});

it("selects only the team ID for the requested team", async () => {
  const team = { id: 42 };
  executeTakeFirst.mockResolvedValue(team);

  expect(await findTeamById(42)).toBe(team);
  expect(selectFrom).toHaveBeenCalledWith("teams");
  expect(select).toHaveBeenCalledWith("id");
  expect(where).toHaveBeenCalledWith("id", "=", 42);
  expect(executeTakeFirst).toHaveBeenCalledWith();
});

it("returns undefined when the team does not exist", async () => {
  executeTakeFirst.mockResolvedValue(undefined);

  expect(await findTeamById(404)).toBeUndefined();
  expect(where).toHaveBeenCalledWith("id", "=", 404);
});
