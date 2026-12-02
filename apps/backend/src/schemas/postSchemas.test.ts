import { describe, expect, it } from "@jest/globals";
import {
  createPostSchema,
  FEED_DEFAULT_LIMIT,
  feedQuerySchema,
  POST_MAX_LENGTH,
  updatePostSchema,
} from "./postSchemas.js";

describe("createPostSchema", () => {
  it("trims the content and defaults the team tags to none", () => {
    expect(createPostSchema.parse({ content: "  What a goal  " })).toEqual({
      content: "What a goal",
      teamIds: [],
      images: [],
    });
  });

  it("drops duplicate team tags", () => {
    expect(
      createPostSchema.parse({ content: "Derby day", teamIds: [7, 7, 3] }),
    ).toEqual({ content: "Derby day", teamIds: [7, 3], images: [] });
  });

  it.each([
    {},
    { content: "   " },
    { content: "x".repeat(POST_MAX_LENGTH + 1) },
    { content: "Hi", teamIds: [1, 2, 3, 4, 5, 6] },
    { content: "Hi", teamIds: [0] },
    { content: "Hi", teamIds: ["1"] },
    { content: "Hi", userId: 1 },
  ])("rejects invalid post %j", (input) => {
    expect(createPostSchema.safeParse(input).success).toBe(false);
  });
});

describe("updatePostSchema", () => {
  it("trims the content, allows it empty and drops duplicate team tags", () => {
    expect(updatePostSchema.parse({ content: "  ", teamIds: [4, 4] })).toEqual({
      content: "",
      teamIds: [4],
    });
  });

  it.each([
    {},
    { content: "x".repeat(POST_MAX_LENGTH + 1) },
    { content: "Hi", teamIds: [1, 2, 3, 4, 5, 6] },
    { content: "Hi", images: [] },
  ])("rejects invalid edit %j", (input) => {
    expect(updatePostSchema.safeParse(input).success).toBe(false);
  });
});

describe("feedQuerySchema", () => {
  it("defaults the limit and leaves the cursor unset", () => {
    expect(feedQuerySchema.parse({})).toEqual({ limit: FEED_DEFAULT_LIMIT });
  });

  it("decodes a cursor into its keyset parts", () => {
    expect(
      feedQuerySchema.parse({ cursor: "1760400000000_42", limit: "5" }),
    ).toEqual({
      cursor: { createdAt: new Date(1760400000000), id: 42 },
      limit: 5,
    });
  });

  it.each([
    { cursor: "42" },
    { cursor: "1760400000000_0" },
    { cursor: "1760400000000_42_7" },
    { cursor: ["1760400000000_42"] },
    { cursor: "99999999999999999999_42" },
    { limit: "0" },
    { limit: "51" },
    { limit: "1.5" },
    { limit: "many" },
  ])("rejects invalid feed query %j", (input) => {
    expect(feedQuerySchema.safeParse(input).success).toBe(false);
  });
});
