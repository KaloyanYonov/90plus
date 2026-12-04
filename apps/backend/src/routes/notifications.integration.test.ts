import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";
import { startTestServer } from "../test/server.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let authorId: number;
let readerId: number;
let fanId: number;
let authorCookie: string;
let readerCookie: string;
let fanCookie: string;
let postId: number;
let commentId: number;

const author = { email: "author@example.com", password: "password" };
const reader = { email: "reader@example.com", password: "password" };
const fan = { email: "fan@example.com", password: "password" };

interface NotificationBody {
  id: number;
  type: string;
  reaction: string | null;
  actor: { id: number; username: string };
  postId: number;
  groupId: number | null;
  commentId: number | null;
  preview: string;
  isRead: boolean;
  createdAt: string;
}

function request(method: string, path: string, body?: unknown, cookie = "") {
  return fetch(`${server.baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function register(credentials: typeof author, username: string) {
  const response = await request(
    "POST",
    "/register",
    { ...credentials, username },
    "",
  );
  return (await response.json()).user.id as number;
}

async function login(credentials: typeof author) {
  const response = await request("POST", "/login", credentials, "");
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

async function react(path: string, type: "like" | "dislike", cookie: string) {
  const response = await request("PUT", path, { type }, cookie);
  expect(response.status).toBe(200);
}

async function comment(
  cookie: string,
  content: string,
  parentId: number | null = null,
  onPost = postId,
) {
  const response = await request(
    "POST",
    `/posts/${onPost}/comments`,
    { content, parentId },
    cookie,
  );
  expect(response.status).toBe(201);
  return (await response.json()).comment.id as number;
}

async function notificationsOf(cookie: string, query = "") {
  const response = await request(
    "GET",
    `/notifications${query}`,
    undefined,
    cookie,
  );
  expect(response.status).toBe(200);
  return (await response.json()) as {
    notifications: NotificationBody[];
    nextCursor: string | null;
  };
}

async function listOf(cookie: string) {
  return (await notificationsOf(cookie)).notifications;
}

async function unreadCountOf(cookie: string) {
  const response = await request(
    "GET",
    "/notifications/unread-count",
    undefined,
    cookie,
  );
  expect(response.status).toBe(200);
  return (await response.json()).unreadCount as number;
}

function seedNotification(createdAt: Date, actorId = readerId) {
  return database.db
    .insertInto("notifications")
    .values({
      recipient_id: authorId,
      actor_id: actorId,
      type: "comment",
      post_id: postId,
      comment_id: commentId,
      created_at: createdAt,
    })
    .returning("id")
    .executeTakeFirstOrThrow()
    .then((row) => row.id);
}

beforeAll(async () => {
  database = await createTestDatabase();
  server = await startTestServer();
}, 30000);

beforeEach(async () => {
  await database.db.deleteFrom("groups").execute();
  await database.db.deleteFrom("comments").execute();
  await database.db.deleteFrom("posts").execute();
  await database.db.deleteFrom("users").execute();

  authorId = await register(author, "author");
  readerId = await register(reader, "reader");
  fanId = await register(fan, "fan");
  authorCookie = await login(author);
  readerCookie = await login(reader);
  fanCookie = await login(fan);

  const post = await database.db
    .insertInto("posts")
    .values({ user_id: authorId, content: "What a comeback" })
    .returning("id")
    .executeTakeFirstOrThrow();
  postId = post.id;

  const seeded = await database.db
    .insertInto("comments")
    .values({ post_id: postId, user_id: authorId, content: "Unreal" })
    .returning("id")
    .executeTakeFirstOrThrow();
  commentId = seeded.id;
});

afterAll(async () => {
  try {
    await server?.close();
  } finally {
    await database?.cleanup();
  }
});

it("notifies the post author about a reaction and keeps one notification per reactor", async () => {
  await react(`/posts/${postId}/reactions`, "like", readerCookie);

  const [liked] = await listOf(authorCookie);
  expect(liked).toEqual({
    id: expect.any(Number),
    type: "post_reaction",
    reaction: "like",
    actor: expect.objectContaining({ id: readerId, username: "reader" }),
    postId,
    groupId: null,
    commentId: null,
    preview: "What a comeback",
    isRead: false,
    createdAt: expect.any(String),
  });

  await request(
    "POST",
    `/notifications/${liked!.id}/read`,
    undefined,
    authorCookie,
  );
  await react(`/posts/${postId}/reactions`, "dislike", readerCookie);

  const switched = await listOf(authorCookie);
  expect(switched).toHaveLength(1);
  expect(switched[0]).toMatchObject({ reaction: "dislike", isRead: false });

  await request(
    "DELETE",
    `/posts/${postId}/reactions`,
    undefined,
    readerCookie,
  );
  expect(await listOf(authorCookie)).toEqual([]);
});

it("notifies the comment author about reactions on their comment", async () => {
  await react(`/comments/${commentId}/reactions`, "like", readerCookie);

  expect(await listOf(authorCookie)).toEqual([
    expect.objectContaining({
      type: "comment_reaction",
      reaction: "like",
      postId,
      commentId,
      preview: "Unreal",
    }),
  ]);

  await request(
    "DELETE",
    `/comments/${commentId}/reactions`,
    undefined,
    readerCookie,
  );
  expect(await listOf(authorCookie)).toEqual([]);
});

it("notifies the post author about a new comment", async () => {
  const created = await comment(readerCookie, "Best match of the season");

  expect(await listOf(authorCookie)).toEqual([
    expect.objectContaining({
      type: "comment",
      reaction: null,
      actor: expect.objectContaining({ id: readerId }),
      commentId: created,
      preview: "Best match of the season",
    }),
  ]);
});

it("notifies the replied-to author and the post author about a reply", async () => {
  const readerComment = await comment(readerCookie, "Agreed");
  const reply = await comment(fanCookie, "Me too", readerComment);

  expect(await listOf(readerCookie)).toEqual([
    expect.objectContaining({
      type: "reply",
      actor: expect.objectContaining({ id: fanId }),
      commentId: reply,
    }),
  ]);
  expect((await listOf(authorCookie)).map((item) => item.type)).toEqual([
    "comment",
    "comment",
  ]);
});

it("sends the post author only a reply when someone replies to their comment", async () => {
  const reply = await comment(readerCookie, "Fair point", commentId);

  expect(await listOf(authorCookie)).toEqual([
    expect.objectContaining({ type: "reply", commentId: reply }),
  ]);
});

it("never notifies you about your own reactions, comments or replies", async () => {
  await react(`/posts/${postId}/reactions`, "like", authorCookie);
  await react(`/comments/${commentId}/reactions`, "like", authorCookie);
  const own = await comment(authorCookie, "Talking to myself");
  await comment(authorCookie, "Still me", own);

  expect(await listOf(authorCookie)).toEqual([]);
  expect(await unreadCountOf(authorCookie)).toBe(0);
});

it("notifies about group posts and carries the group id", async () => {
  const group = await database.db
    .insertInto("groups")
    .values({ name: "Gooners", creator_id: authorId })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.db
    .insertInto("group_members")
    .values([
      { group_id: group.id, user_id: authorId },
      { group_id: group.id, user_id: readerId },
    ])
    .execute();
  const groupPost = await database.db
    .insertInto("posts")
    .values({ user_id: authorId, group_id: group.id, content: "Matchday" })
    .returning("id")
    .executeTakeFirstOrThrow();

  await comment(readerCookie, "Come on", null, groupPost.id);

  expect(await listOf(authorCookie)).toEqual([
    expect.objectContaining({
      type: "comment",
      postId: groupPost.id,
      groupId: group.id,
    }),
  ]);
});

it("removes the notification when its comment is deleted", async () => {
  const created = await comment(readerCookie, "Oops");
  const deleted = await request(
    "DELETE",
    `/comments/${created}`,
    undefined,
    readerCookie,
  );
  expect(deleted.status).toBe(200);

  expect(await listOf(authorCookie)).toEqual([]);
});

it("lists newest first and pages without skipping or repeating", async () => {
  const oldest = await seedNotification(new Date("2026-12-01T09:00:00.000Z"));
  const middle = await seedNotification(
    new Date("2026-12-02T09:00:00.000Z"),
    fanId,
  );
  await database.db
    .insertInto("notifications")
    .values({
      recipient_id: authorId,
      actor_id: readerId,
      type: "post_reaction",
      reaction: "like",
      post_id: postId,
      created_at: new Date("2026-12-03T09:00:00.000Z"),
    })
    .execute();

  const first = await notificationsOf(authorCookie, "?limit=2");
  expect(first.notifications.map((item) => item.type)).toEqual([
    "post_reaction",
    "comment",
  ]);
  expect(first.notifications[1]!.id).toBe(middle);
  expect(first.nextCursor).not.toBeNull();

  const second = await notificationsOf(
    authorCookie,
    `?limit=2&cursor=${first.nextCursor}`,
  );
  expect(second.notifications.map((item) => item.id)).toEqual([oldest]);
  expect(second.nextCursor).toBeNull();
});

it("only lists the viewer's own notifications", async () => {
  await seedNotification(new Date());

  expect(await listOf(readerCookie)).toEqual([]);
  expect(await unreadCountOf(readerCookie)).toBe(0);
});

it("counts unread notifications and marks one or all of them read", async () => {
  const first = await seedNotification(new Date("2026-12-01T09:00:00.000Z"));
  await seedNotification(new Date("2026-12-02T09:00:00.000Z"), fanId);
  expect(await unreadCountOf(authorCookie)).toBe(2);

  const readOne = await request(
    "POST",
    `/notifications/${first}/read`,
    undefined,
    authorCookie,
  );
  expect(readOne.status).toBe(200);
  expect(await readOne.json()).toEqual({ unreadCount: 1 });
  expect(
    (await listOf(authorCookie)).map((item) => [item.id, item.isRead]),
  ).toEqual([
    [expect.any(Number), false],
    [first, true],
  ]);

  const readAll = await request(
    "POST",
    "/notifications/read-all",
    undefined,
    authorCookie,
  );
  expect(readAll.status).toBe(200);
  expect(await readAll.json()).toEqual({ unreadCount: 0 });
  expect(await unreadCountOf(authorCookie)).toBe(0);
  expect((await listOf(authorCookie)).every((item) => item.isRead)).toBe(true);
});

it.each([
  ["someone else's", "reader"],
  ["a missing", "missing"],
  ["a malformed", "malformed"],
])("returns 404 when marking %s notification read", async (_, target) => {
  const id = await seedNotification(new Date());
  const path =
    target === "missing"
      ? `/notifications/${id + 1000}/read`
      : target === "malformed"
        ? "/notifications/abc/read"
        : `/notifications/${id}/read`;
  const cookie = target === "reader" ? readerCookie : authorCookie;

  const response = await request("POST", path, undefined, cookie);
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Notification not found" });
  expect(await unreadCountOf(authorCookie)).toBe(1);
});

it.each([
  ["GET", "/notifications"],
  ["GET", "/notifications/unread-count"],
  ["POST", "/notifications/read-all"],
  ["POST", "/notifications/1/read"],
])("rejects %s %s without a session", async (method, path) => {
  const response = await request(method, path);
  expect(response.status).toBe(401);
});

it.each([
  ["?cursor=nope", "Cursor is not valid"],
  ["?limit=0", "Limit must be between 1 and 50"],
  ["?limit=51", "Limit must be between 1 and 50"],
  ["?limit=two", "Limit must be between 1 and 50"],
])("rejects the query %s", async (query, error) => {
  const response = await request(
    "GET",
    `/notifications${query}`,
    undefined,
    authorCookie,
  );
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error });
});
