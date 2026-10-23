import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";
import { startTestServer } from "../test/server.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let viewer: { id: number; cookie: string };
let other: typeof viewer;
let outsider: typeof viewer;

function request(
  path: string,
  method = "GET",
  body?: unknown,
  cookie = viewer.cookie,
) {
  return fetch(`${server.baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function register(username: string) {
  const credentials = {
    email: `${username}@example.com`,
    password: "password",
  };
  const registered = await request(
    "/register",
    "POST",
    { ...credentials, username },
    "",
  );
  expect(registered.status).toBe(201);
  const { user } = await registered.json();
  const login = await request("/login", "POST", credentials, "");
  return {
    id: user.id as number,
    cookie: login.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0])
      .join("; "),
  };
}

async function profile(userId: number, cookie = viewer.cookie) {
  const response = await request(`/users/${userId}`, "GET", undefined, cookie);
  expect(response.status).toBe(200);
  return (await response.json()).user;
}

beforeAll(async () => {
  database = await createTestDatabase();
  server = await startTestServer();
}, 30000);

beforeEach(async () => {
  await database.db.deleteFrom("users").execute();
  await database.db.deleteFrom("teams").execute();
  viewer = await register("viewer");
  other = await register("other");
  outsider = await register("outsider");
});

afterAll(async () => {
  try {
    await server?.close();
  } finally {
    await database?.cleanup();
  }
});

it("follows and unfollows idempotently, with directional counts and viewer-specific state", async () => {
  expect(await profile(other.id)).toMatchObject({
    followerCount: 0,
    followingCount: 0,
    isFollowing: false,
  });
  const path = `/users/${other.id}/follow`;
  const summary = { followerCount: 1, followingCount: 0, isFollowing: true };
  const followed = await request(path, "PUT");
  expect(followed.status).toBe(200);
  expect(await followed.json()).toEqual(summary);
  expect(await (await request(path, "PUT")).json()).toEqual(summary);
  expect(await profile(other.id)).toMatchObject(summary);
  expect(await profile(other.id, outsider.cookie)).toMatchObject({
    ...summary,
    isFollowing: false,
  });
  expect(await profile(viewer.id)).toMatchObject({
    followerCount: 0,
    followingCount: 1,
    isFollowing: false,
  });
  await request(`/users/${viewer.id}/follow`, "PUT", undefined, other.cookie);
  expect(await profile(viewer.id, other.cookie)).toMatchObject({
    followerCount: 1,
    followingCount: 1,
    isFollowing: true,
  });
  const removed = { followerCount: 0, followingCount: 1, isFollowing: false };
  const unfollowed = await request(path, "DELETE");
  expect(unfollowed.status).toBe(200);
  expect(await unfollowed.json()).toEqual(removed);
  expect(await (await request(path, "DELETE")).json()).toEqual(removed);
  expect(await profile(other.id)).toMatchObject(removed);
  expect(await profile(viewer.id)).toMatchObject({
    followerCount: 1,
    followingCount: 0,
    isFollowing: false,
  });
});

it("requires authentication, validates ids, rejects self-follow and missing users", async () => {
  for (const method of ["PUT", "DELETE"]) {
    expect(
      (await request(`/users/${other.id}/follow`, method, undefined, ""))
        .status,
    ).toBe(401);
    for (const id of ["abc", "0", "-1", "1.5", "9007199254740992"]) {
      expect((await request(`/users/${id}/follow`, method)).status).toBe(400);
    }
    expect((await request(`/users/${viewer.id}/follow`, method)).status).toBe(
      400,
    );
    expect((await request("/users/2147483647/follow", method)).status).toBe(
      404,
    );
  }
  expect((await request("/feed/following", "GET", undefined, "")).status).toBe(
    401,
  );
  expect((await request("/feed/following?cursor=bad")).status).toBe(400);
  expect((await request("/feed/following?limit=0")).status).toBe(400);
});

it.each(["followers", "following"] as const)(
  "lists a different profile's %s with stable pagination and public author fields only",
  async (direction) => {
    await database.db
      .insertInto("follows")
      .values([
        { follower_id: viewer.id, following_id: other.id },
        { follower_id: outsider.id, following_id: other.id },
        { follower_id: other.id, following_id: viewer.id },
        { follower_id: other.id, following_id: outsider.id },
      ])
      .execute();
    const team = await database.db
      .insertInto("teams")
      .values({
        external_id: 57,
        name: "Arsenal FC",
        short_name: "Arsenal",
        tla: "ARS",
        crest_url: null,
      })
      .returning("id")
      .executeTakeFirstOrThrow();
    await database.db
      .updateTable("users")
      .set({ favorite_team_id: team.id })
      .where("id", "=", viewer.id)
      .execute();
    const path = `/users/${other.id}/${direction}`;
    const first = await request(
      `${path}?limit=1`,
      "GET",
      undefined,
      outsider.cookie,
    );
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({
      users: [
        {
          id: viewer.id,
          username: "viewer",
          firstName: null,
          lastName: null,
          profilePictureUrl: null,
          favoriteTeam: {
            name: "Arsenal FC",
            shortName: "Arsenal",
            tla: "ARS",
            crestUrl: null,
          },
        },
      ],
      nextCursor: String(viewer.id),
    });
    const second = await request(`${path}?limit=1&cursor=${viewer.id}`);
    expect(second.status).toBe(200);
    expect(await second.json()).toEqual({
      users: [
        {
          id: outsider.id,
          username: "outsider",
          firstName: null,
          lastName: null,
          profilePictureUrl: null,
          favoriteTeam: null,
        },
      ],
      nextCursor: null,
    });
    const all = await (await request(path)).json();
    expect(all.users.map((user: { id: number }) => user.id)).toEqual([
      viewer.id,
      outsider.id,
    ]);
    expect(all.nextCursor).toBeNull();
    const own = await (
      await request(`/users/${viewer.id}/${direction}`)
    ).json();
    expect(own.users.map((user: { id: number }) => user.id)).toEqual([
      other.id,
    ]);
  },
);

it.each(["followers", "following"])(
  "validates %s list requests, requires login and distinguishes empty from missing profiles",
  async (direction) => {
    const path = `/users/${other.id}/${direction}`;
    expect(await (await request(path)).json()).toEqual({
      users: [],
      nextCursor: null,
    });
    expect((await request(path, "GET", undefined, "")).status).toBe(401);
    expect((await request(`/users/2147483647/${direction}`)).status).toBe(404);
    for (const id of ["abc", "0", "-1", "1.5", "9007199254740992"]) {
      expect((await request(`/users/${id}/${direction}`)).status).toBe(400);
    }
    for (const query of [
      "limit=0",
      "limit=51",
      "limit=1.5",
      "cursor=bad",
      "cursor=0",
      "cursor=-1",
      "cursor=1.5",
      "cursor=9007199254740992",
      "cursor=1&cursor=2",
    ]) {
      expect((await request(`${path}?${query}`)).status).toBe(400);
    }
    expect((await request(`${path}?limit=50`)).status).toBe(200);
  },
);

it("enforces database constraints and cascades both sides when users are deleted", async () => {
  await expect(
    database.db
      .insertInto("follows")
      .values({
        follower_id: viewer.id,
        following_id: viewer.id,
      })
      .execute(),
  ).rejects.toMatchObject({ code: "23514" });
  await expect(
    database.db
      .insertInto("follows")
      .values({
        follower_id: viewer.id,
        following_id: 2147483647,
      })
      .execute(),
  ).rejects.toMatchObject({ code: "23503" });
  await request(`/users/${other.id}/follow`, "PUT");
  await request(`/users/${viewer.id}/follow`, "PUT", undefined, other.cookie);
  await database.db.deleteFrom("users").where("id", "=", other.id).execute();
  expect(await database.db.selectFrom("follows").selectAll().execute()).toEqual(
    [],
  );
  expect(await profile(viewer.id)).toMatchObject({
    followerCount: 0,
    followingCount: 0,
    isFollowing: false,
  });
});

it("paginates only non-group posts by followed authors and reflects unfollow immediately", async () => {
  const createdAt = new Date("2026-10-23T10:00:00.000Z");
  const group = await database.db
    .insertInto("groups")
    .values({
      name: "Private feed",
      creator_id: other.id,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  const posts = await database.db
    .insertInto("posts")
    .values([
      { user_id: other.id, content: "Older", created_at: createdAt },
      { user_id: other.id, content: "Newer", created_at: createdAt },
      { user_id: outsider.id, content: "Not followed" },
      { user_id: viewer.id, content: "My own post" },
      { user_id: other.id, content: "Group post", group_id: group.id },
    ])
    .returning("id")
    .execute();
  expect(await (await request("/feed/following")).json()).toEqual({
    posts: [],
    nextCursor: null,
  });
  await request(`/users/${other.id}/follow`, "PUT");
  const first = await (await request("/feed/following?limit=1")).json();
  expect(first.posts.map((post: { id: number }) => post.id)).toEqual([
    posts[1]!.id,
  ]);
  expect(first.posts[0]).toMatchObject({
    author: { id: other.id },
    content: "Newer",
    commentCount: 0,
    reactions: { counts: { like: 0, dislike: 0 }, viewerReaction: null },
  });
  expect(typeof first.nextCursor).toBe("string");
  const second = await (
    await request(
      `/feed/following?limit=1&cursor=${encodeURIComponent(first.nextCursor)}`,
    )
  ).json();
  expect(second.posts.map((post: { id: number }) => post.id)).toEqual([
    posts[0]!.id,
  ]);
  expect(second.nextCursor).toBeNull();
  expect(
    await (
      await request("/feed/following", "GET", undefined, outsider.cookie)
    ).json(),
  ).toEqual({
    posts: [],
    nextCursor: null,
  });
  const global = await (await request("/feed/global")).json();
  expect(global.posts).toHaveLength(4);
  await request(`/users/${other.id}/follow`, "DELETE");
  expect(await (await request("/feed/following")).json()).toEqual({
    posts: [],
    nextCursor: null,
  });
});
