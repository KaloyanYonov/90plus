import { describe, expect, it } from "@jest/globals";
import { userIdParamsSchema } from "./userSchemas.js";

describe("userIdParamsSchema", () => {
  it("parses a digit string into a number", () => {
    expect(userIdParamsSchema.parse({ id: "42" })).toEqual({ id: 42 });
  });

  it.each(["0", "-1", "1.5", "1e3", "0x10", " 7 ", "abc", "", undefined])(
    "rejects %j",
    (id) => {
      const result = userIdParamsSchema.safeParse({ id });

      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toBe(
        "User id must be a positive integer",
      );
    },
  );

  it("rejects an id beyond the safe integer range", () => {
    expect(
      userIdParamsSchema.safeParse({ id: "9007199254740993" }).success,
    ).toBe(false);
  });
});
