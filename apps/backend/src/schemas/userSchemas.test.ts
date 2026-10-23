import { describe, expect, it } from "@jest/globals";
import {
  updateProfileSchema,
  userIdParamsSchema,
  USER_SEARCH_DEFAULT_LIMIT,
  USER_SEARCH_MAX_LENGTH,
  userSearchQuerySchema,
} from "./userSchemas.js";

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

describe("updateProfileSchema", () => {
  it("accepts completing onboarding with or without profile fields", () => {
    expect(updateProfileSchema.parse({ onboardingCompleted: true })).toEqual({
      onboardingCompleted: true,
    });
    expect(
      updateProfileSchema.parse({
        onboardingCompleted: true,
        firstName: " Alex ",
        lastName: null,
        favoriteTeamId: 12,
      }),
    ).toEqual({
      onboardingCompleted: true,
      firstName: "Alex",
      lastName: null,
      favoriteTeamId: 12,
    });
  });

  it("accepts partial profile updates and explicit null clears", () => {
    expect(
      updateProfileSchema.parse({ bio: null, favoriteTeamId: 12 }),
    ).toEqual({ bio: null, favoriteTeamId: 12 });
  });

  it.each([
    {},
    { id: 12, bio: "Not allowed" },
    { firstName: "   " },
    { bio: "x".repeat(501) },
    { profilePictureUrl: "javascript:alert(1)" },
    { profilePictureUrl: "://invalid" },
    { favoriteTeamId: 0 },
    { onboardingCompleted: false },
    { onboardingCompleted: "true" },
    { onboardingCompleted: null },
  ])("rejects invalid profile update %j", (input) => {
    expect(updateProfileSchema.safeParse(input).success).toBe(false);
  });
});

describe("userSearchQuerySchema", () => {
  it("trims the query, defaults the limit and leaves the cursor unset", () => {
    expect(userSearchQuerySchema.parse({ q: "  kalo  " })).toEqual({
      q: "kalo",
      limit: USER_SEARCH_DEFAULT_LIMIT,
    });
  });

  it("decodes a cursor into its keyset parts", () => {
    expect(
      userSearchQuerySchema.parse({ q: "kalo", cursor: "a2Fsbw.42" }),
    ).toEqual({
      q: "kalo",
      cursor: { text: "kalo", id: 42 },
      limit: USER_SEARCH_DEFAULT_LIMIT,
    });
  });

  it("keeps a query that only wildcards would match", () => {
    expect(userSearchQuerySchema.parse({ q: "100%" }).q).toBe("100%");
  });

  it.each([
    {},
    { q: "" },
    { q: " a " },
    { q: "x".repeat(USER_SEARCH_MAX_LENGTH + 1) },
    { q: ["kalo"] },
    { q: "kalo", cursor: "kalo" },
    { q: "kalo", cursor: "a2Fsbw" },
    { q: "kalo", cursor: "a2Fsbw.0" },
    { q: "kalo", cursor: "a2Fsbw.1.2" },
    { q: "kalo", cursor: "a2Fsbw.99999999999999999999" },
    { q: "kalo", limit: "0" },
    { q: "kalo", limit: "51" },
    { q: "kalo", limit: "1.5" },
    { q: "kalo", limit: "many" },
  ])("rejects invalid search query %j", (input) => {
    expect(userSearchQuerySchema.safeParse(input).success).toBe(false);
  });
});
