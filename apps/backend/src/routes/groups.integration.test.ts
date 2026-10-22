import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";
import { startTestServer } from "../test/server.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Awaited<ReturnType<typeof startTestServer>>;
let creator: { id: number; cookie: string };
let member: typeof creator;
let outsider: typeof creator;
let groupId: number;

function request(
  path: string,
  method = "GET",
  body?: unknown,
  cookie = creator.cookie,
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

async function publish() {
  const response = await request(`/groups/${groupId}/posts`, "POST", {
    content: "Group only",
  });
  expect(response.status).toBe(201);
  return (await response.json()).post.id as number;
}

beforeAll(async () => {
  database = await createTestDatabase();
  server = await startTestServer();
}, 30000);

beforeEach(async () => {
  await database.db.deleteFrom("groups").execute();
  await database.db.deleteFrom("posts").execute();
  await database.db.deleteFrom("users").execute();
  await database.db.deleteFrom("teams").execute();
  creator = await register("creator");
  member = await register("member");
  outsider = await register("outsider");
  const response = await request("/groups", "POST", {
    name: "  Match day  ",
    description: "Football chat",
  });
  expect(response.status).toBe(201);
  groupId = (await response.json()).group.id;
});

afterAll(async () => {
  try {
    await server?.close();
  } finally {
    await database?.cleanup();
  }
});

it("creates a public group with exactly one creator and validates input and authentication", async () => {
  const response = await request("/groups");
  expect(await response.json()).toEqual({
    groups: [
      {
        id: groupId,
        name: "Match day",
        description: "Football chat",
        creatorId: creator.id,
        memberCount: 1,
        isMember: true,
        isCreator: true,
      },
    ],
  });
  expect((await request("/groups", "GET", undefined, "")).status).toBe(401);
  expect((await request("/groups", "POST", { name: " " })).status).toBe(400);
  expect(
    (await request("/groups", "POST", { name: "a".repeat(101) })).status,
  ).toBe(400);
  expect(
    (
      await request("/groups", "POST", {
        name: "Valid",
        description: "a".repeat(1001),
      })
    ).status,
  ).toBe(400);
  expect((await request("/groups/invalid")).status).toBe(404);
  expect((await request("/groups/999999/join", "POST")).status).toBe(404);
});

it("joins idempotently, leaves, and protects the creator", async () => {
  const join = () =>
    request(`/groups/${groupId}/join`, "POST", undefined, member.cookie);
  expect((await join()).status).toBe(200);
  const joined = (await (await join()).json()).group;
  expect(joined).toMatchObject({
    memberCount: 2,
    isMember: true,
    isCreator: false,
  });
  expect(
    (await request(`/groups/${groupId}/membership`, "DELETE")).status,
  ).toBe(403);
  expect(
    (await request(`/groups/${groupId}/members/${creator.id}`, "DELETE"))
      .status,
  ).toBe(403);
  const left = await request(
    `/groups/${groupId}/membership`,
    "DELETE",
    undefined,
    member.cookie,
  );
  expect((await left.json()).group).toMatchObject({
    memberCount: 1,
    isMember: false,
  });
  expect((await join()).status).toBe(200);
});

it("allows only the creator to add and remove members; removal is not a ban", async () => {
  const path = `/groups/${groupId}/members`;
  expect(
    (await request(path, "POST", { userId: outsider.id }, member.cookie))
      .status,
  ).toBe(403);
  expect((await request(path, "POST", { userId: 999999 })).status).toBe(404);
  expect((await request(path, "POST", { userId: "invalid" })).status).toBe(400);
  expect((await request(path, "POST", { userId: member.id })).status).toBe(200);
  expect(
    (
      await request(
        `${path}/${member.id}`,
        "DELETE",
        undefined,
        outsider.cookie,
      )
    ).status,
  ).toBe(403);
  const removed = await request(`${path}/${member.id}`, "DELETE");
  expect((await removed.json()).members).toEqual([
    {
      id: creator.id,
      username: "creator",
      firstName: null,
      lastName: null,
      profilePictureUrl: null,
      favoriteTeam: null,
    },
  ]);
  expect(
    (
      await request(
        `/groups/${groupId}/posts`,
        "POST",
        { content: "No longer a member" },
        member.cookie,
      )
    ).status,
  ).toBe(403);
  expect(
    (await request(`/groups/${groupId}/join`, "POST", undefined, member.cookie))
      .status,
  ).toBe(200);
});

it("lets only the creator edit or delete the group, taking its posts along", async () => {
  const postId = await publish();
  const edit = { name: "Renamed", description: "New plan" };
  expect(
    (await request(`/groups/${groupId}`, "PUT", edit, member.cookie)).status,
  ).toBe(403);
  expect(
    (await request(`/groups/${groupId}`, "DELETE", undefined, outsider.cookie))
      .status,
  ).toBe(403);
  expect(
    (await request(`/groups/${groupId}`, "PUT", { name: " " })).status,
  ).toBe(400);
  const renamed = await request(`/groups/${groupId}`, "PUT", edit);
  expect((await renamed.json()).group).toMatchObject({
    ...edit,
    memberCount: 1,
  });
  expect((await request(`/groups/${groupId}`, "DELETE")).status).toBe(200);
  expect((await request(`/groups/${groupId}`)).status).toBe(404);
  expect(
    await database.db
      .selectFrom("posts")
      .select("id")
      .where("id", "=", postId)
      .executeTakeFirst(),
  ).toBeUndefined();
});

it("keeps group posts out of global and team feeds and scopes post URLs to the correct group", async () => {
  const team = await database.db
    .insertInto("teams")
    .values({
      external_id: 57,
      name: "Arsenal",
      short_name: null,
      tla: "ARS",
      crest_url: null,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.db
    .updateTable("users")
    .set({ favorite_team_id: team.id })
    .where("id", "=", creator.id)
    .execute();
  const created = await request(`/groups/${groupId}/posts`, "POST", {
    content: "Group only",
    teamIds: [team.id],
  });
  const groupPost = (await created.json()).post;
  expect(groupPost.groupId).toBe(groupId);
  const publicResponse = await request("/posts", "POST", {
    content: "Public",
    teamIds: [team.id],
  });
  const publicPost = (await publicResponse.json()).post;
  for (const scope of ["global", "team"]) {
    const page = await (await request(`/feed/${scope}`)).json();
    expect(page.posts.map((post: { id: number }) => post.id)).toEqual([
      publicPost.id,
    ]);
  }
  expect((await request(`/posts/${groupPost.id}`)).status).toBe(404);
  const groupPage = await (
    await request(`/groups/${groupId}/posts`, "GET", undefined, outsider.cookie)
  ).json();
  expect(groupPage.posts).toEqual([groupPost]);
  expect(
    (
      await request(
        `/groups/${groupId}/posts/${groupPost.id}`,
        "GET",
        undefined,
        outsider.cookie,
      )
    ).status,
  ).toBe(200);
  expect(
    (await request(`/groups/${groupId}/posts/${publicPost.id}`)).status,
  ).toBe(404);
  const second = await request("/groups", "POST", { name: "Another group" });
  const secondId = (await second.json()).group.id;
  expect(
    (await request(`/groups/${secondId}/posts/${groupPost.id}`)).status,
  ).toBe(404);
});

it("paginates only the requested group's posts without repeats", async () => {
  const first = await publish();
  const second = await publish();
  const page = await (await request(`/groups/${groupId}/posts?limit=1`)).json();
  expect(page.posts.map((post: { id: number }) => post.id)).toEqual([second]);
  expect(typeof page.nextCursor).toBe("string");
  const next = await (
    await request(
      `/groups/${groupId}/posts?limit=1&cursor=${encodeURIComponent(page.nextCursor)}`,
    )
  ).json();
  expect(next.posts.map((post: { id: number }) => post.id)).toEqual([first]);
  expect(next.nextCursor).toBeNull();
  expect((await request(`/groups/${groupId}/posts?limit=0`)).status).toBe(400);
});

it("requires membership to post, comment, reply, and react, including after leaving", async () => {
  const postId = await publish();
  expect(
    (
      await request(
        `/groups/${groupId}/posts`,
        "POST",
        { content: "Not joined" },
        member.cookie,
      )
    ).status,
  ).toBe(403);
  const response = await request(`/posts/${postId}/comments`, "POST", {
    content: "Root comment",
  });
  expect(response.status).toBe(201);
  const commentId = (await response.json()).comment.id;
  const writes: [string, string, unknown][] = [
    [`/posts/${postId}/comments`, "POST", { content: "Comment" }],
    [
      `/posts/${postId}/comments`,
      "POST",
      { content: "Reply", parentId: commentId },
    ],
    [`/posts/${postId}/reactions`, "PUT", { type: "like" }],
    [`/posts/${postId}/reactions`, "DELETE", undefined],
    [`/comments/${commentId}/reactions`, "PUT", { type: "like" }],
    [`/comments/${commentId}/reactions`, "DELETE", undefined],
  ];
  for (const [path, method, body] of writes) {
    expect((await request(path, method, body, member.cookie)).status).toBe(403);
  }
  expect(
    (
      await request(
        `/posts/${postId}/comments`,
        "GET",
        undefined,
        member.cookie,
      )
    ).status,
  ).toBe(200);
  expect(
    (
      await request(
        `/comments/${commentId}/replies`,
        "GET",
        undefined,
        member.cookie,
      )
    ).status,
  ).toBe(200);
  await request(`/groups/${groupId}/join`, "POST", undefined, member.cookie);
  for (const [path, method, body] of writes) {
    expect([200, 201]).toContain(
      (await request(path, method, body, member.cookie)).status,
    );
  }
  await request(
    `/groups/${groupId}/membership`,
    "DELETE",
    undefined,
    member.cookie,
  );
  expect(
    (
      await request(
        `/posts/${postId}/comments`,
        "POST",
        { content: "After leaving" },
        member.cookie,
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await request(
        `/posts/${postId}/reactions`,
        "PUT",
        { type: "like" },
        member.cookie,
      )
    ).status,
  ).toBe(403);
});
