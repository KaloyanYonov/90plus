import { expect, it } from "@jest/globals";
import { commentNotifications, reactionNotification } from "./notifications.js";

const AUTHOR = 1;
const READER = 2;
const FAN = 3;

it.each([
  ["a post reaction", null, "post_reaction"],
  ["a comment reaction", 9, "comment_reaction"],
] as const)("notifies the author about %s", (_, commentId, type) => {
  expect(
    reactionNotification({
      actorId: READER,
      authorId: AUTHOR,
      postId: 5,
      commentId,
      reaction: "like",
    }),
  ).toEqual({
    recipient_id: AUTHOR,
    actor_id: READER,
    type,
    reaction: "like",
    post_id: 5,
    comment_id: commentId,
  });
});

it("ignores reactions to your own work", () => {
  expect(
    reactionNotification({
      actorId: AUTHOR,
      authorId: AUTHOR,
      postId: 5,
      commentId: null,
      reaction: "dislike",
    }),
  ).toBeNull();
});

it.each([
  ["a comment from someone else", READER, null, [[AUTHOR, "comment"]]],
  ["a comment on your own post", AUTHOR, null, []],
  [
    "a reply to a third person",
    FAN,
    READER,
    [
      [READER, "reply"],
      [AUTHOR, "comment"],
    ],
  ],
  ["a reply to the post author", READER, AUTHOR, [[AUTHOR, "reply"]]],
  ["the post author replying", AUTHOR, READER, [[READER, "reply"]]],
  ["a reply to yourself", READER, READER, [[AUTHOR, "comment"]]],
  ["the post author replying to themselves", AUTHOR, AUTHOR, []],
] as const)("routes %s", (_, actorId, parentAuthorId, expected) => {
  const drafts = commentNotifications({
    actorId,
    postAuthorId: AUTHOR,
    parentAuthorId,
    postId: 5,
    commentId: 11,
  });

  expect(drafts.map((draft) => [draft.recipient_id, draft.type])).toEqual(
    expected,
  );
});
