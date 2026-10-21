import type { Server } from "node:http";
import { promisify } from "node:util";
import { afterAll, beforeAll, beforeEach, expect, it } from "@jest/globals";
import { createTestDatabase } from "../test/database.js";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let server: Server;
let baseUrl: string;
let cookieHeader: string;

const viewer = { email: "viewer@example.com", password: "password" };

interface Seed {
  username: string;
  firstName?: string;
  lastName?: string;
}

const seeds: Seed[] = [
  { username: "kalo", firstName: "Kaloyan", lastName: "Yonov" },
  { username: "bigkalo" },
  { username: "kante", firstName: "Ngolo", lastName: "Kante" },
  { username: "alexsmith", firstName: "Alex", lastName: "Smith" },
  { username: "smithy", firstName: "Jordan" },
  { username: "keeper_99", lastName: "Smith" },
];

function post(path: string, body: unknown) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function get(path: string, cookie = cookieHeader) {
  return fetch(`${baseUrl}${path}`, { headers: { Cookie: cookie } });
}

function search(query: string, cookie = cookieHeader) {
  return get(`/users?q=${encodeURIComponent(query)}`, cookie);
}

async function usernamesFrom(response: Response): Promise<string[]> {
  const body = await response.json();
  return body.users.map((user: { username: string }) => user.username);
}

beforeAll(async () => {
  database = await createTestDatabase();
  const { app } = await import("../app.js");
  app.on("error", () => {});
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No server port");
  baseUrl = `http://127.0.0.1:${address.port}`;
}, 30000);

beforeEach(async () => {
  await database.db.deleteFrom("users").execute();

  await post("/register", { ...viewer, username: "viewer" });
  for (const seed of seeds) {
    await post("/register", {
      email: `${seed.username}@example.com`,
      username: seed.username,
      password: "password",
    });
    await database.db
      .updateTable("users")
      .set({
        first_name: seed.firstName ?? null,
        last_name: seed.lastName ?? null,
      })
      .where("username", "=", seed.username)
      .execute();
  }

  const login = await post("/login", viewer);
  cookieHeader = login.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
});

afterAll(async () => {
  try {
    if (server) await promisify(server.close.bind(server))();
  } finally {
    await database?.cleanup();
  }
});

it("matches part of a username whatever the casing", async () => {
  const response = await search("KaLo");

  expect(response.status).toBe(200);
  expect(await usernamesFrom(response)).toEqual(["bigkalo", "kalo"]);
});

it("matches part of a first name, last name, or the two together", async () => {
  expect(await usernamesFrom(await search("alex"))).toEqual(["alexsmith"]);
  expect(await usernamesFrom(await search("smith"))).toEqual([
    "alexsmith",
    "keeper_99",
    "smithy",
  ]);
  expect(await usernamesFrom(await search("alex s"))).toEqual(["alexsmith"]);
});

it("serves the public profile fields without the email", async () => {
  const body = await (await search("alexsmith")).json();

  expect(body.users).toEqual([
    {
      id: expect.any(Number),
      username: "alexsmith",
      firstName: "Alex",
      lastName: "Smith",
      profilePictureUrl: null,
      favoriteTeam: null,
    },
  ]);
  expect(JSON.stringify(body)).not.toContain("@example.com");
});

it("includes the favourite team of a matching user", async () => {
  const arsenal = await database.db
    .insertInto("teams")
    .values({
      external_id: 57,
      name: "Arsenal FC",
      short_name: "Arsenal",
      tla: "ARS",
      crest_url: "https://example.com/arsenal.png",
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.db
    .updateTable("users")
    .set({ favorite_team_id: arsenal.id })
    .where("username", "=", "alexsmith")
    .execute();

  const body = await (await search("alexsmith")).json();

  expect(body.users[0].favoriteTeam).toEqual({
    name: "Arsenal FC",
    shortName: "Arsenal",
    tla: "ARS",
    crestUrl: "https://example.com/arsenal.png",
  });
  await database.db.deleteFrom("teams").execute();
});

it("walks the whole result set alphabetically through the cursor", async () => {
  const seen: string[] = [];
  let cursor: string | null = null;

  do {
    const page: Response = await get(
      `/users?q=ka&limit=2${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
    );
    expect(page.status).toBe(200);
    const body = await page.json();
    expect(body.users.length).toBeLessThanOrEqual(2);
    seen.push(...body.users.map((user: { username: string }) => user.username));
    cursor = body.nextCursor;
  } while (cursor);

  expect(seen).toEqual(["bigkalo", "kalo", "kante"]);
});

it("stops paging once the last page is served", async () => {
  const body = await (await get("/users?q=kalo&limit=2")).json();

  expect(body.users).toHaveLength(2);
  expect(body.nextCursor).toBeNull();
});

it("treats wildcard characters in the query as ordinary text", async () => {
  expect(await usernamesFrom(await search("%%"))).toEqual([]);
  expect(await usernamesFrom(await search("k_lo"))).toEqual([]);
  expect(await usernamesFrom(await search("er_9"))).toEqual(["keeper_99"]);
});

it("serves an empty page when nothing matches", async () => {
  const response = await search("nobodyhere");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ users: [], nextCursor: null });
});

it.each([
  "/users",
  "/users?q=",
  "/users?q=a",
  "/users?q=kalo&limit=0",
  "/users?q=kalo&limit=51",
  "/users?q=kalo&cursor=nope",
  "/users?q=kalo&cursor=a_1",
  `/users?q=${"x".repeat(51)}`,
])("rejects the invalid search %s", async (path) => {
  const response = await get(path);

  expect(response.status).toBe(400);
  expect((await response.json()).error).toEqual(expect.any(String));
});

it("requires a signed in user", async () => {
  const response = await search("kalo", "");

  expect(response.status).toBe(401);
});
