import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";
import { startTestServer } from "../test/server.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let authorId: number;
let readerId: number;
let readerCookie: string;
let authorCookie: string;
let postId: number;
let commentId: number;

const author = { email: "author@example.com", password: "password" };
const reader = { email: "reader@example.com", password: "password" };

interface Reactions {
  counts: { like: number; dislike: number };
  viewerReaction: "like" | "dislike" | null;
}

function request(method: string, path: string, body?: unknown, cookie = "") {
  return fetch(`${server.baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

function get(path: string, cookie = authorCookie) {
  return request("GET", path, undefined, cookie);
}

function put(path: string, body: unknown, cookie = authorCookie) {
  return request("PUT", path, body, cookie);
}

function del(path: string, cookie = authorCookie) {
  return request("DELETE", path, undefined, cookie);
}

async function register(credentials: typeof author, username: string) {
  const response = await request(
    "POST",
    "/register",
    { ...credentials, username },
    "",
  );
  return (await response.json()).user.id;
}

async function login(credentials: typeof author) {
  const response = await request("POST", "/login", credentials, "");
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

async function react(
  path: string,
  type: "like" | "dislike",
  cookie = authorCookie,
) {
  const response = await put(path, { type }, cookie);
  expect(response.status).toBe(200);
  return (await response.json()).reactions as Reactions;
}

async function postReactions(cookie = authorCookie) {
  const response = await get(`/posts/${postId}`, cookie);
  return (await response.json()).post.reactions as Reactions;
}

async function reactorPage(path: string) {
  const response = await get(path);
  expect(response.status).toBe(200);
  return (await response.json()) as {
    users: { id: number; username: string }[];
    nextCursor: string | null;
  };
}

function seedReaction(userId: number, type: "like" | "dislike", at: Date) {
  return database.db
    .insertInto("post_reactions")
    .values({ post_id: postId, user_id: userId, type, created_at: at })
    .execute();
}

beforeAll(async () => {
  database = await createTestDatabase();
  server = await startTestServer();
}, 30000);

beforeEach(async () => {
  await database.db.deleteFrom("comments").execute();
  await database.db.deleteFrom("posts").execute();
  await database.db.deleteFrom("users").execute();

  authorId = await register(author, "author");
  readerId = await register(reader, "reader");
  authorCookie = await login(author);
  readerCookie = await login(reader);

  const post = await database.db
    .insertInto("posts")
    .values({ user_id: authorId, content: "What a comeback" })
    .returning("id")
    .executeTakeFirstOrThrow();
  postId = post.id;

  const comment = await database.db
    .insertInto("comments")
    .values({ post_id: postId, user_id: authorId, content: "Unreal" })
    .returning("id")
    .executeTakeFirstOrThrow();
  commentId = comment.id;
});

afterAll(async () => {
  try {
    await server?.close();
  } finally {
    await database?.cleanup();
  }
});

it("switches a like to a dislike instead of counting both", async () => {
  const liked = await react(`/posts/${postId}/reactions`, "like");
  expect(liked).toEqual({
    counts: { like: 1, dislike: 0 },
    viewerReaction: "like",
  });

  const disliked = await react(`/posts/${postId}/reactions`, "dislike");
  expect(disliked).toEqual({
    counts: { like: 0, dislike: 1 },
    viewerReaction: "dislike",
  });
  expect(await postReactions()).toEqual(disliked);
});

it("clears the viewer's reaction and stays cleared when repeated", async () => {
  await react(`/posts/${postId}/reactions`, "like");

  const cleared = await del(`/posts/${postId}/reactions`);
  expect(cleared.status).toBe(200);
  expect((await cleared.json()).reactions).toEqual({
    counts: { like: 0, dislike: 0 },
    viewerReaction: null,
  });

  const again = await del(`/posts/${postId}/reactions`);
  expect(again.status).toBe(200);
  expect(await postReactions()).toEqual({
    counts: { like: 0, dislike: 0 },
    viewerReaction: null,
  });
});

it("counts everyone's reactions but reports only the viewer's own", async () => {
  await react(`/posts/${postId}/reactions`, "like", readerCookie);
  await react(`/posts/${postId}/reactions`, "dislike");

  expect(await postReactions()).toEqual({
    counts: { like: 1, dislike: 1 },
    viewerReaction: "dislike",
  });
  expect(await postReactions(readerCookie)).toEqual({
    counts: { like: 1, dislike: 1 },
    viewerReaction: "like",
  });
});

it("serves comment reactions with the comment list", async () => {
  const reacted = await react(`/comments/${commentId}/reactions`, "like");
  expect(reacted).toEqual({
    counts: { like: 1, dislike: 0 },
    viewerReaction: "like",
  });

  const page = await get(`/posts/${postId}/comments`);
  const [comment] = (await page.json()).comments;
  expect(comment.reactions).toEqual(reacted);
});

it("lists the people who reacted with one type, newest first", async () => {
  await seedReaction(authorId, "like", new Date("2026-10-16T09:00:00.000Z"));
  await seedReaction(readerId, "dislike", new Date("2026-10-16T10:00:00.000Z"));

  const liked = await reactorPage(`/posts/${postId}/reactions?type=like`);
  expect(liked.users.map((user) => user.username)).toEqual(["author"]);
  expect(liked.nextCursor).toBeNull();

  const disliked = await reactorPage(`/posts/${postId}/reactions?type=dislike`);
  expect(disliked.users.map((user) => user.username)).toEqual(["reader"]);
});

it("pages the reactor list without skipping or repeating anyone", async () => {
  const fanId = await register(
    { email: "fan@example.com", password: "password" },
    "fan",
  );
  await seedReaction(authorId, "like", new Date("2026-10-16T09:00:00.000Z"));
  await seedReaction(readerId, "like", new Date("2026-10-16T10:00:00.000Z"));
  await seedReaction(fanId, "like", new Date("2026-10-16T11:00:00.000Z"));

  const first = await reactorPage(
    `/posts/${postId}/reactions?type=like&limit=2`,
  );
  expect(first.users.map((user) => user.username)).toEqual(["fan", "reader"]);
  expect(first.nextCursor).toBe(
    `${new Date("2026-10-16T10:00:00.000Z").getTime()}_${readerId}`,
  );

  const second = await reactorPage(
    `/posts/${postId}/reactions?type=like&limit=2&cursor=${first.nextCursor}`,
  );
  expect(second.users.map((user) => user.username)).toEqual(["author"]);
  expect(second.nextCursor).toBeNull();
});

it("serves an empty list when nobody reacted with that type", async () => {
  const page = await reactorPage(`/posts/${postId}/reactions?type=like`);

  expect(page).toEqual({ users: [], nextCursor: null });
});

it("lists the people who reacted to a comment", async () => {
  await react(`/comments/${commentId}/reactions`, "like", readerCookie);

  const page = await reactorPage(`/comments/${commentId}/reactions?type=like`);

  expect(page.users.map((user) => user.username)).toEqual(["reader"]);
  expect(page.users[0]?.id).toBe(readerId);
});

it.each([
  { query: "?type=love", error: "Reaction type must be like or dislike" },
  { query: "", error: "Reaction type must be like or dislike" },
  { query: "?type=like&cursor=nonsense", error: "Cursor is not valid" },
  { query: "?type=like&limit=0", error: "Limit must be between 1 and 50" },
])("rejects the reactor query $query", async ({ query }) => {
  const response = await get(`/posts/${postId}/reactions${query}`);

  expect(response.status).toBe(400);
});

it.each([
  { path: "/posts/999999/reactions?type=like", error: "Post not found" },
  { path: "/comments/999999/reactions?type=like", error: "Comment not found" },
])("returns 404 for the reactor list on $path", async ({ path, error }) => {
  const response = await get(path);

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error });
});

it("rejects a reaction type it does not know", async () => {
  const response = await put(`/posts/${postId}/reactions`, { type: "love" });

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    error: "Reaction type must be like or dislike",
  });
});

it.each([
  { path: "/posts/999999/reactions", error: "Post not found" },
  { path: "/comments/999999/reactions", error: "Comment not found" },
])("returns 404 for a reaction on $path", async ({ path, error }) => {
  const response = await put(path, { type: "like" });

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error });
});

it.each([
  { method: "PUT", path: `/posts/1/reactions` },
  { method: "DELETE", path: `/comments/1/reactions` },
])("requires an access token for $method $path", async ({ method, path }) => {
  const response = await request(method, path, { type: "like" }, "");

  expect(response.status).toBe(401);
});
