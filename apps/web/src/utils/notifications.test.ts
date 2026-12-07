import { expect, it } from "vitest";
import {
  notificationAction,
  notificationKind,
  notificationPath,
  unreadBadgeLabel,
} from "./notifications";

it.each([
  ["post_reaction", "like", "like"],
  ["comment_reaction", "dislike", "dislike"],
  ["comment", null, "comment"],
  ["reply", null, "comment"],
] as const)("shows a %s (%s) as %s", (type, reaction, expected) => {
  expect(notificationKind({ type, reaction })).toBe(expected);
});

it.each([
  ["post_reaction", "like", "liked your post"],
  ["post_reaction", "dislike", "disliked your post"],
  ["comment_reaction", "like", "liked your comment"],
  ["comment_reaction", "dislike", "disliked your comment"],
  ["comment", null, "commented on your post"],
  ["reply", null, "replied to your comment"],
] as const)("describes a %s (%s)", (type, reaction, expected) => {
  expect(notificationAction({ type, reaction })).toBe(expected);
});

it.each([
  [null, "/posts/5"],
  [3, "/groups/3/posts/5"],
])("links group %s to %s", (groupId, expected) => {
  expect(notificationPath({ postId: 5, groupId })).toBe(expected);
});

it.each([
  [1, "1"],
  [9, "9"],
  [10, "9+"],
])("shows %i unread as %s", (count, expected) => {
  expect(unreadBadgeLabel(count)).toBe(expected);
});
