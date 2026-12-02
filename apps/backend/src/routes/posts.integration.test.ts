import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { stubCloudinary } from "../test/cloudinary.js";
import { createTestDatabase } from "../test/database.js";
import { startTestServer } from "../test/server.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let viewerId: number;
let otherId: number;
let cookieHeader: string;
let arsenalId: number;
let chelseaId: number;

const cloudinary = stubCloudinary();

const viewer = { email: "viewer@example.com", password: "password" };
const other = { email: "other@example.com", password: "password" };

function post(path: string, body: unknown, cookie = cookieHeader) {
  return fetch(`${server.baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
  });
}

function send(
  method: "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  cookie = cookieHeader,
) {
  return fetch(`${server.baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

function get(path: string, cookie = cookieHeader) {
  return fetch(`${server.baseUrl}${path}`, { headers: { Cookie: cookie } });
}

function attachment(userId: number) {
  const publicId = `90plus/attachments/${userId}/${randomUUID()}`;
  return { publicId, url: cloudinary.url(publicId) };
}

async function register(credentials: typeof viewer, username: string) {
  const response = await post("/register", { ...credentials, username }, "");
  return (await response.json()).user.id;
}

async function feedPage(path: string) {
  return (await get(path)).json() as Promise<{
    posts: {
      id: number;
      content: string;
      author: {
        favoriteTeam: { tla: string | null } | null;
        featuredBadge: { id: string; image: string | null } | null;
      };
    }[];
    nextCursor: string | null;
  }>;
}

function seedPost(authorId: number, content: string, createdAt: Date) {
  return database.db
    .insertInto("posts")
    .values({ user_id: authorId, content, created_at: createdAt })
    .returning("id")
    .executeTakeFirstOrThrow();
}

async function seedGroupPost(authorId: number, content: string) {
  const group = await database.db
    .insertInto("groups")
    .values({ name: "Gooners", creator_id: authorId })
    .returning("id")
    .executeTakeFirstOrThrow();
  return database.db
    .insertInto("posts")
    .values({ user_id: authorId, group_id: group.id, content })
    .returning("id")
    .executeTakeFirstOrThrow();
}

function seedReaction(
  postId: number,
  userId: number,
  type: "like" | "dislike",
  createdAt = new Date(),
) {
  return database.db
    .insertInto("post_reactions")
    .values({ post_id: postId, user_id: userId, type, created_at: createdAt })
    .execute();
}

beforeAll(async () => {
  database = await createTestDatabase();
  server = await startTestServer();
}, 30000);

beforeEach(async () => {
  await database.db.deleteFrom("posts").execute();
  await database.db.deleteFrom("users").execute();
  await database.db.deleteFrom("teams").execute();

  viewerId = await register(viewer, "viewer");
  otherId = await register(other, "other");

  const login = await post("/login", viewer, "");
  cookieHeader = login.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

  const teams = await database.db
    .insertInto("teams")
    .values([
      {
        external_id: 57,
        name: "Arsenal FC",
        short_name: "Arsenal",
        tla: "ARS",
        crest_url: "https://example.com/arsenal.png",
      },
      {
        external_id: 61,
        name: "Chelsea FC",
        short_name: "Chelsea",
        tla: "CHE",
        crest_url: null,
      },
    ])
    .returning(["id", "tla"])
    .execute();
  arsenalId = teams.find((team) => team.tla === "ARS")!.id;
  chelseaId = teams.find((team) => team.tla === "CHE")!.id;
});

afterAll(async () => {
  cloudinary.restore();
  try {
    await server?.close();
  } finally {
    await database?.cleanup();
  }
});

it("creates a post with its tagged teams and serves it on the global feed", async () => {
  const response = await post("/posts", {
    content: "  What a comeback  ",
    teamIds: [chelseaId, arsenalId, arsenalId],
  });

  expect(response.status).toBe(201);
  const created = (await response.json()).post;
  expect(created).toEqual({
    id: expect.any(Number),
    content: "What a comeback",
    createdAt: expect.any(String),
    editedAt: null,
    author: {
      id: viewerId,
      username: "viewer",
      firstName: null,
      lastName: null,
      profilePictureUrl: null,
      favoriteTeam: null,
      featuredBadge: null,
    },
    teams: [
      {
        id: arsenalId,
        name: "Arsenal FC",
        shortName: "Arsenal",
        tla: "ARS",
        crestUrl: "https://example.com/arsenal.png",
      },
      {
        id: chelseaId,
        name: "Chelsea FC",
        shortName: "Chelsea",
        tla: "CHE",
        crestUrl: null,
      },
    ],
    images: [],
    commentCount: 0,
    reactions: { counts: { like: 0, dislike: 0 }, viewerReaction: null },
  });

  const feed = await feedPage("/feed/global");
  expect(feed).toEqual({ posts: [created], nextCursor: null });
});

it("shows the author's featured badge on their posts", async () => {
  await database.db
    .insertInto("user_badges")
    .values({ user_id: otherId, badge_id: "mikel-arteta", price: 100 })
    .execute();
  await database.db
    .updateTable("users")
    .set({ featured_badge_id: "mikel-arteta" })
    .where("id", "=", otherId)
    .execute();
  await seedPost(otherId, "Badge on show", new Date("2026-10-14T10:00:00Z"));
  await seedPost(viewerId, "No badge", new Date("2026-10-14T09:00:00Z"));

  const feed = await feedPage("/feed/global");
  expect(feed.posts.map((entry) => entry.author.featuredBadge)).toEqual([
    {
      id: "mikel-arteta",
      name: "Mikel Arteta",
      icon: "target",
      image: "/badges/arteta.webp",
    },
    null,
  ]);
});

it.each([
  { body: { content: "   " }, error: "Post content is required" },
  {
    body: { content: "Hi", teamIds: [999999] },
    error: "One or more tagged teams were not found",
  },
])("rejects an invalid post %j", async ({ body, error }) => {
  const response = await post("/posts", body);

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error });
  expect(await database.db.selectFrom("posts").selectAll().execute()).toEqual(
    [],
  );
});

it("pages the global feed newest first without skipping or repeating posts", async () => {
  const sameInstant = new Date("2026-10-14T10:00:00.000Z");
  const older = new Date("2026-10-14T09:00:00.000Z");
  const first = await seedPost(viewerId, "first", sameInstant);
  const second = await seedPost(otherId, "second", sameInstant);
  const third = await seedPost(viewerId, "third", older);

  const firstPage = await feedPage("/feed/global?limit=2");
  expect(firstPage.posts.map((post) => post.id)).toEqual([second.id, first.id]);
  expect(firstPage.nextCursor).toBe(`${sameInstant.getTime()}_${first.id}`);

  const secondPage = await feedPage(
    `/feed/global?limit=2&cursor=${firstPage.nextCursor}`,
  );
  expect(secondPage).toEqual({
    posts: [expect.objectContaining({ id: third.id, content: "third" })],
    nextCursor: null,
  });
});

it("serves only posts tagged with the favourite team on the team feed", async () => {
  await post("/posts", { content: "Arsenal win", teamIds: [arsenalId] });
  await post("/posts", { content: "Chelsea win", teamIds: [chelseaId] });
  await post("/posts", { content: "No tags" });
  await database.db
    .updateTable("users")
    .set({ favorite_team_id: arsenalId })
    .where("id", "=", viewerId)
    .execute();

  const feed = await feedPage("/feed/team");

  expect(feed.posts.map((post) => post.content)).toEqual(["Arsenal win"]);
  expect(feed.posts[0]?.author.favoriteTeam?.tla).toBe("ARS");
});

it("falls back to the global feed when the user has no favourite team", async () => {
  await post("/posts", { content: "Arsenal win", teamIds: [arsenalId] });
  await post("/posts", { content: "No tags" });

  const feed = await feedPage("/feed/team");

  expect(feed.posts.map((post) => post.content)).toEqual([
    "No tags",
    "Arsenal win",
  ]);
});

it("rejects an invalid feed cursor", async () => {
  const response = await get("/feed/global?cursor=nonsense");

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "Cursor is not valid" });
});

it.each([
  "/posts",
  "/feed/global",
  "/feed/team",
  "/users/1/posts",
  "/users/1/likes",
])("requires an access token for %s", async (path) => {
  const response =
    path === "/posts"
      ? await post(path, { content: "Hi" }, "")
      : await get(path, "");

  expect(response.status).toBe(401);
});

it("attaches your own uploaded images to a post and refuses anyone else's", async () => {
  const mine = [1, 2].map(() => attachment(viewerId).url);
  const theirs = attachment(otherId).url;

  const created = await post("/posts", { content: "Matchday", images: mine });
  expect(created.status).toBe(201);
  expect((await created.json()).post.images).toEqual(mine);

  const imagesOnly = await post("/posts", { content: "", images: [mine[0]] });
  expect(imagesOnly.status).toBe(201);
  expect((await post("/posts", { content: "" })).status).toBe(400);

  const refused = await post("/posts", { content: "Nope", images: [theirs] });
  expect(refused.status).toBe(400);
  expect(await refused.json()).toEqual({
    error: "Images must be ones you uploaded",
  });

  const tooMany = await post("/posts", {
    content: "Nope",
    images: Array.from({ length: 5 }, () => mine[0]),
  });
  expect(tooMany.status).toBe(400);
});

it("edits your own post's text and tagged teams and marks it as edited", async () => {
  const created = await post("/posts", {
    content: "First take",
    teamIds: [arsenalId],
  });
  const { id } = (await created.json()).post;

  const response = await send("PATCH", `/posts/${id}`, {
    content: "  Second take  ",
    teamIds: [chelseaId, chelseaId],
  });

  expect(response.status).toBe(200);
  const edited = (await response.json()).post;
  expect(edited).toMatchObject({
    id,
    content: "Second take",
    editedAt: expect.any(String),
    teams: [{ id: chelseaId, tla: "CHE" }],
  });
  expect((await (await get(`/posts/${id}`)).json()).post).toEqual(edited);
});

it("lets an image-only edit drop the text but never empties a post", async () => {
  const withImage = await post("/posts", {
    content: "Look at this",
    images: [attachment(viewerId).url],
  });
  const textOnly = await post("/posts", { content: "Just words" });
  const imagePostId = (await withImage.json()).post.id;
  const textPostId = (await textOnly.json()).post.id;

  const cleared = await send("PATCH", `/posts/${imagePostId}`, {
    content: " ",
  });
  expect(cleared.status).toBe(200);
  expect((await cleared.json()).post.content).toBe("");

  const emptied = await send("PATCH", `/posts/${textPostId}`, { content: "" });
  expect(emptied.status).toBe(400);
  expect(await emptied.json()).toEqual({ error: "Post content is required" });
});

it("rejects invalid edits", async () => {
  const created = await post("/posts", { content: "Original" });
  const path = `/posts/${(await created.json()).post.id}`;

  const cases = [
    [{ content: "x".repeat(501) }, "Post must be at most 500 characters"],
    [
      { content: "Too many", teamIds: [1, 2, 3, 4, 5, 6] },
      "A post can tag at most 5 teams",
    ],
    [{ content: "Images", images: [] }, expect.any(String)],
    [{}, "Post content is required"],
    [
      { content: "Ghost team", teamIds: [999999] },
      "One or more tagged teams were not found",
    ],
  ] as const;

  for (const [body, error] of cases) {
    const response = await send("PATCH", path, body);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
  }

  expect((await (await get(path)).json()).post.content).toBe("Original");
});

it("only lets the author edit or delete a post", async () => {
  const { id } = await seedPost(otherId, "Not yours", new Date());

  for (const method of ["PATCH", "DELETE"] as const) {
    const body = method === "PATCH" ? { content: "Hijacked" } : undefined;
    const forbidden = await send(method, `/posts/${id}`, body);
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toEqual({
      error: `You cannot ${method === "PATCH" ? "edit" : "delete"} this post`,
    });

    expect((await send(method, "/posts/999999", body)).status).toBe(404);
    expect((await send(method, "/posts/abc", body)).status).toBe(404);
    expect((await send(method, `/posts/${id}`, body, "")).status).toBe(401);
  }

  expect((await (await get(`/posts/${id}`)).json()).post.content).toBe(
    "Not yours",
  );
});

it("deletes your post with its comments and removes all their images", async () => {
  const postImage = attachment(viewerId);
  const commentImage = attachment(otherId);
  const created = await post("/posts", {
    content: "Going soon",
    images: [postImage.url],
  });
  const { id } = (await created.json()).post;
  await database.db
    .insertInto("comments")
    .values({
      post_id: id,
      user_id: otherId,
      content: "Nice",
      images: [commentImage.url],
    })
    .execute();
  cloudinary.reset();

  const response = await send("DELETE", `/posts/${id}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ deleted: id });
  expect((await get(`/posts/${id}`)).status).toBe(404);
  expect(
    await database.db.selectFrom("comments").selectAll().execute(),
  ).toEqual([]);
  expect(cloudinary.calls).toEqual([
    { endpoint: "destroy", publicId: postImage.publicId },
    { endpoint: "destroy", publicId: commentImage.publicId },
  ]);
});

it("keeps the post when its images cannot be removed", async () => {
  const created = await post("/posts", {
    content: "Sticky",
    images: [attachment(viewerId).url],
  });
  const { id } = (await created.json()).post;
  cloudinary.status = 500;

  const response = await send("DELETE", `/posts/${id}`);
  cloudinary.status = 200;

  expect(response.status).toBe(502);
  expect((await get(`/posts/${id}`)).status).toBe(200);
});

it("needs group membership to edit a group post but not to delete it", async () => {
  const group = await database.db
    .insertInto("groups")
    .values({ name: "Gooners", creator_id: otherId })
    .returning("id")
    .executeTakeFirstOrThrow();
  const { id } = await database.db
    .insertInto("posts")
    .values({ user_id: viewerId, group_id: group.id, content: "Left already" })
    .returning("id")
    .executeTakeFirstOrThrow();

  const edit = await send("PATCH", `/posts/${id}`, { content: "Sneaky" });
  expect(edit.status).toBe(403);
  expect(await edit.json()).toEqual({
    error: "Join this group to participate",
  });

  await database.db
    .insertInto("group_members")
    .values({ group_id: group.id, user_id: viewerId })
    .execute();
  const memberEdit = await send("PATCH", `/posts/${id}`, { content: "Fixed" });
  expect(memberEdit.status).toBe(200);
  expect((await memberEdit.json()).post).toMatchObject({
    groupId: group.id,
    content: "Fixed",
  });

  await database.db
    .deleteFrom("group_members")
    .where("user_id", "=", viewerId)
    .execute();
  expect((await send("DELETE", `/posts/${id}`)).status).toBe(200);
});

it("pages a user's posts newest first, leaving out other authors and group posts", async () => {
  const sameInstant = new Date("2026-10-14T10:00:00.000Z");
  const first = await seedPost(otherId, "first", sameInstant);
  const second = await seedPost(otherId, "second", sameInstant);
  const third = await seedPost(
    otherId,
    "third",
    new Date("2026-10-14T09:00:00.000Z"),
  );
  await seedPost(viewerId, "someone else", sameInstant);
  await seedGroupPost(otherId, "group only");
  await seedReaction(second.id, viewerId, "like");

  const firstPage = await (await get(`/users/${otherId}/posts?limit=2`)).json();
  expect(firstPage.posts).toEqual([
    expect.objectContaining({
      id: second.id,
      author: expect.objectContaining({ id: otherId }),
      reactions: { counts: { like: 1, dislike: 0 }, viewerReaction: "like" },
    }),
    expect.objectContaining({ id: first.id }),
  ]);
  expect(firstPage.nextCursor).toBe(`${sameInstant.getTime()}_${first.id}`);

  const secondPage = await feedPage(
    `/users/${otherId}/posts?limit=2&cursor=${firstPage.nextCursor}`,
  );
  expect(secondPage).toEqual({
    posts: [expect.objectContaining({ id: third.id, content: "third" })],
    nextCursor: null,
  });
});

it("pages the posts a user liked, most recently liked first, without dislikes or group posts", async () => {
  const likedLater = new Date("2026-10-14T10:00:00.000Z");
  const likedEarlier = new Date("2026-10-14T09:00:00.000Z");
  const postedLast = new Date("2026-10-14T12:00:00.000Z");
  const oldest = await seedPost(viewerId, "liked early", postedLast);
  const tieLow = await seedPost(viewerId, "tie low", likedEarlier);
  const tieHigh = await seedPost(otherId, "tie high", likedEarlier);
  const disliked = await seedPost(viewerId, "disliked", likedEarlier);
  const groupPost = await seedGroupPost(viewerId, "group only");
  const notLiked = await seedPost(
    viewerId,
    "liked by viewer only",
    likedEarlier,
  );
  await seedReaction(oldest.id, otherId, "like", likedEarlier);
  await seedReaction(tieLow.id, otherId, "like", likedLater);
  await seedReaction(tieHigh.id, otherId, "like", likedLater);
  await seedReaction(disliked.id, otherId, "dislike", likedLater);
  await seedReaction(groupPost.id, otherId, "like", likedLater);
  await seedReaction(notLiked.id, viewerId, "like", likedLater);
  await seedReaction(tieHigh.id, viewerId, "dislike");

  const firstPage = await (await get(`/users/${otherId}/likes?limit=2`)).json();
  expect(firstPage.posts).toEqual([
    expect.objectContaining({
      id: tieHigh.id,
      reactions: {
        counts: { like: 1, dislike: 1 },
        viewerReaction: "dislike",
      },
    }),
    expect.objectContaining({ id: tieLow.id }),
  ]);
  expect(firstPage.nextCursor).toBe(`${likedLater.getTime()}_${tieLow.id}`);

  const secondPage = await feedPage(
    `/users/${otherId}/likes?limit=2&cursor=${firstPage.nextCursor}`,
  );
  expect(secondPage).toEqual({
    posts: [expect.objectContaining({ id: oldest.id, content: "liked early" })],
    nextCursor: null,
  });
});

it("drops a post from a user's likes once the like is cleared", async () => {
  const { id } = await seedPost(otherId, "fickle", new Date());
  expect(
    (await send("PUT", `/posts/${id}/reactions`, { type: "like" })).status,
  ).toBe(200);
  expect((await feedPage(`/users/${viewerId}/likes`)).posts).toHaveLength(1);

  await send("DELETE", `/posts/${id}/reactions`);

  expect(await feedPage(`/users/${viewerId}/likes`)).toEqual({
    posts: [],
    nextCursor: null,
  });
});

it.each(["posts", "likes"])(
  "returns 404 for the %s of a user who does not exist",
  async (tab) => {
    const response = await get(`/users/${otherId + 1000}/${tab}`);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "User not found" });
  },
);

it.each([
  ["posts", "/users/abc/posts", "User id must be a positive integer"],
  ["likes", "/users/0/likes", "User id must be a positive integer"],
  ["posts", "/users/1/posts?cursor=nonsense", "Cursor is not valid"],
  ["likes", "/users/1/likes?cursor=nonsense", "Cursor is not valid"],
  ["posts", "/users/1/posts?limit=0", "Limit must be between 1 and 50"],
  ["likes", "/users/1/likes?limit=51", "Limit must be between 1 and 50"],
])("rejects invalid user %s queries: %s", async (_tab, path, error) => {
  const response = await get(path);

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error });
});
