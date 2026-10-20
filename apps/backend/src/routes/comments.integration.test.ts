import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { stubCloudinary } from "../test/cloudinary.js";
import { createTestDatabase } from "../test/database.js";
import { startTestServer } from "../test/server.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let authorId: number;
let readerId: number;
let authorCookie: string;
let readerCookie: string;
let postId: number;

const cloudinary = stubCloudinary();

const author = { email: "author@example.com", password: "password" };
const reader = { email: "reader@example.com", password: "password" };

interface CommentBody {
  id: number;
  postId: number;
  parentId: number | null;
  content: string;
  replyCount: number;
}

interface CommentPageBody {
  comments: CommentBody[];
  nextCursor: string | null;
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

function post(path: string, body: unknown, cookie = authorCookie) {
  return request("POST", path, body, cookie);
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

async function comment(
  content: string,
  parentId: number | null = null,
  cookie = authorCookie,
) {
  const response = await post(
    `/posts/${postId}/comments`,
    { content, parentId },
    cookie,
  );
  expect(response.status).toBe(201);
  return (await response.json()).comment as CommentBody;
}

async function commentPage(path: string) {
  return (await get(path)).json() as Promise<CommentPageBody>;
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

  const created = await database.db
    .insertInto("posts")
    .values({ user_id: authorId, content: "What a comeback" })
    .returning("id")
    .executeTakeFirstOrThrow();
  postId = created.id;
});

afterAll(async () => {
  cloudinary.restore();
  await server?.close();
  await database?.cleanup();
});

it("creates a top-level comment carrying its author", async () => {
  const response = await post(`/posts/${postId}/comments`, {
    content: "  Unreal second half  ",
    parentId: null,
  });

  expect(response.status).toBe(201);
  expect((await response.json()).comment).toEqual({
    id: expect.any(Number),
    postId,
    parentId: null,
    content: "Unreal second half",
    createdAt: expect.any(String),
    author: {
      id: authorId,
      username: "author",
      firstName: null,
      lastName: null,
      profilePictureUrl: null,
      favoriteTeam: null,
    },
    images: [],
    replyCount: 0,
    reactions: { counts: { like: 0, dislike: 0 }, viewerReaction: null },
  });
});

it("nests replies two levels deep and flattens anything below", async () => {
  const root = await comment("Root");
  const reply = await comment("First reply", root.id);
  const deeper = await comment("Reply to the reply", reply.id);
  const deepest = await comment("Reply to the deepest", deeper.id);

  expect(reply.parentId).toBe(root.id);
  expect(deeper.parentId).toBe(reply.id);
  expect(deepest.parentId).toBe(reply.id);

  const rootReplies = await commentPage(`/comments/${root.id}/replies`);
  expect(
    rootReplies.comments.map((entry) => [entry.content, entry.replyCount]),
  ).toEqual([["First reply", 2]]);

  const nested = await commentPage(`/comments/${reply.id}/replies`);
  expect(nested.comments.map((entry) => entry.content)).toEqual([
    "Reply to the reply",
    "Reply to the deepest",
  ]);
});

it("lists top-level comments newest first with their reply counts", async () => {
  const first = await comment("First");
  const second = await comment("Second");
  await comment("Reply to first", first.id);

  const page = await commentPage(`/posts/${postId}/comments`);

  expect(page.nextCursor).toBeNull();
  expect(
    page.comments.map((entry) => [entry.content, entry.replyCount]),
  ).toEqual([
    ["Second", 0],
    ["First", 1],
  ]);
  expect(second.id).toBeGreaterThan(first.id);
});

it("pages comments without skipping or repeating entries", async () => {
  for (let index = 1; index <= 5; index += 1) {
    await comment(`Comment ${index}`);
  }

  const first = await commentPage(`/posts/${postId}/comments?limit=2`);
  expect(first.comments).toHaveLength(2);
  expect(first.nextCursor).not.toBeNull();

  const second = await commentPage(
    `/posts/${postId}/comments?limit=2&cursor=${first.nextCursor}`,
  );
  const third = await commentPage(
    `/posts/${postId}/comments?limit=2&cursor=${second.nextCursor}`,
  );

  const seen = [...first.comments, ...second.comments, ...third.comments];
  expect(seen.map((entry) => entry.content)).toEqual([
    "Comment 5",
    "Comment 4",
    "Comment 3",
    "Comment 2",
    "Comment 1",
  ]);
  expect(third.nextCursor).toBeNull();
});

it("pages replies oldest first", async () => {
  const root = await comment("Root");
  for (let index = 1; index <= 3; index += 1) {
    await comment(`Reply ${index}`, root.id);
  }

  const first = await commentPage(`/comments/${root.id}/replies?limit=2`);
  expect(first.comments.map((entry) => entry.content)).toEqual([
    "Reply 1",
    "Reply 2",
  ]);

  const second = await commentPage(
    `/comments/${root.id}/replies?limit=2&cursor=${first.nextCursor}`,
  );
  expect(second.comments.map((entry) => entry.content)).toEqual(["Reply 3"]);
  expect(second.nextCursor).toBeNull();
});

it("counts every comment and reply on the post and the feed", async () => {
  const root = await comment("Root");
  await comment("Reply", root.id);
  await comment("Another root");

  const single = await (await get(`/posts/${postId}`)).json();
  expect(single.post.commentCount).toBe(3);

  const feed = await (await get("/feed/global")).json();
  expect(feed.posts[0].commentCount).toBe(3);
});

it("reports how many comments a delete removed", async () => {
  const root = await comment("Root");
  const reply = await comment("Reply one", root.id);
  await comment("Reply two", root.id);
  await comment("Nested reply", reply.id);

  const response = await del(`/comments/${root.id}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ removed: 4 });

  const single = await (await get(`/posts/${postId}`)).json();
  expect(single.post.commentCount).toBe(0);
});

it("lets the post author delete someone else's comment", async () => {
  const theirs = await comment("Not my post", null, readerCookie);

  const response = await del(`/comments/${theirs.id}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ removed: 1 });
});

it("rejects deleting someone else's comment on someone else's post", async () => {
  const mine = await comment("Mine");

  const response = await del(`/comments/${mine.id}`, readerCookie);

  expect(response.status).toBe(403);
  const page = await commentPage(`/posts/${postId}/comments`);
  expect(page.comments).toHaveLength(1);
});

it("rejects a reply to a comment from another post", async () => {
  const other = await database.db
    .insertInto("posts")
    .values({ user_id: readerId, content: "Different post" })
    .returning("id")
    .executeTakeFirstOrThrow();
  const stranger = await post(
    `/posts/${other.id}/comments`,
    { content: "Elsewhere", parentId: null },
    authorCookie,
  );
  const strangerId = (await stranger.json()).comment.id;

  const response = await post(`/posts/${postId}/comments`, {
    content: "Crossing posts",
    parentId: strangerId,
  });

  expect(response.status).toBe(400);
});

it("returns 404 for comments on a post that does not exist", async () => {
  expect((await get(`/posts/${postId + 999}/comments`)).status).toBe(200);
  expect(
    (await post(`/posts/${postId + 999}/comments`, { content: "Hi" })).status,
  ).toBe(404);
  expect((await del(`/comments/${999}`)).status).toBe(404);
});

it("rejects an empty comment and one that is too long", async () => {
  expect(
    (await post(`/posts/${postId}/comments`, { content: "   " })).status,
  ).toBe(400);
  expect(
    (await post(`/posts/${postId}/comments`, { content: "x".repeat(501) }))
      .status,
  ).toBe(400);
});

it("keeps images with a comment and deletes them when the thread goes", async () => {
  const publicId = `90plus/attachments/${authorId}/${randomUUID()}`;
  const created = await post(`/posts/${postId}/comments`, {
    content: "Look at this",
    images: [cloudinary.url(publicId)],
  });
  const comment = (await created.json()).comment;
  expect(comment.images).toEqual([cloudinary.url(publicId)]);

  const reply = `90plus/attachments/${authorId}/${randomUUID()}`;
  await post(`/posts/${postId}/comments`, {
    content: "And this",
    parentId: comment.id,
    images: [cloudinary.url(reply)],
  });

  cloudinary.reset();
  const removed = await del(`/comments/${comment.id}`);

  expect(removed.status).toBe(200);
  expect(await removed.json()).toEqual({ removed: 2 });
  expect(cloudinary.calls).toEqual([
    { endpoint: "destroy", publicId },
    { endpoint: "destroy", publicId: reply },
  ]);
});

it("keeps the comment when Cloudinary refuses to drop its images", async () => {
  const publicId = `90plus/attachments/${authorId}/${randomUUID()}`;
  const created = await post(`/posts/${postId}/comments`, {
    content: "Look at this",
    images: [cloudinary.url(publicId)],
  });
  const comment = (await created.json()).comment;

  cloudinary.reset();
  cloudinary.status = 500;
  const removed = await del(`/comments/${comment.id}`);
  cloudinary.status = 200;

  expect(removed.status).toBe(502);
  expect(await removed.json()).toEqual({
    error: "Could not remove the images. Please try again.",
  });

  const page = await commentPage(`/posts/${postId}/comments`);
  expect(page.comments).toHaveLength(1);
});
