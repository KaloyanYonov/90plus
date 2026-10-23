import { sql, type Updateable } from "kysely";
import { db } from "../db.js";
import type { UsersTable } from "../db.js";
import { authorColumns, toAuthor, type Author } from "./authors.js";
import { findTeamById } from "./teams.js";
import { summarizeFollows, type FollowSummary } from "./follows.js";

type ProfileUpdate = Updateable<
  Pick<
    UsersTable,
    | "first_name"
    | "last_name"
    | "bio"
    | "profile_picture_url"
    | "cover_picture_url"
    | "favorite_team_id"
    | "onboarding_completed"
  >
>;

export function findUserById(id: number) {
  return db
    .selectFrom("users")
    .select([
      "id",
      "email",
      "username",
      "onboarding_completed as onboardingCompleted",
    ])
    .where("id", "=", id)
    .executeTakeFirst();
}

export function findFavoriteTeamId(id: number) {
  return db
    .selectFrom("users")
    .select("favorite_team_id")
    .where("id", "=", id)
    .executeTakeFirst();
}

export interface Profile extends Author, FollowSummary {
  bio: string | null;
  cover_picture_url: string | null;
}

export async function findProfileById(
  id: number,
  viewerId: number,
): Promise<Profile | undefined> {
  const row = await db
    .selectFrom("users")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select([
      "users.bio as bio",
      "users.cover_picture_url as cover_picture_url",
      ...authorColumns,
    ])
    .where("users.id", "=", id)
    .executeTakeFirst();

  return (
    row && {
      ...toAuthor(row),
      bio: row.bio,
      cover_picture_url: row.cover_picture_url,
      ...(await summarizeFollows(id, viewerId)),
    }
  );
}

export async function updateProfileById(id: number, profile: ProfileUpdate) {
  if (
    profile.favorite_team_id !== undefined &&
    profile.favorite_team_id !== null
  ) {
    const team = await findTeamById(profile.favorite_team_id);
    if (!team) return "team-not-found" as const;
  }

  const result = await db
    .updateTable("users")
    .set(profile)
    .where("id", "=", id)
    .executeTakeFirst();

  return result.numUpdatedRows > 0n ? "updated" : "user-not-found";
}

export function findUserByEmail(email: string) {
  return db
    .selectFrom("users")
    .selectAll()
    .where("email", "=", email)
    .executeTakeFirst();
}

export function findUserByUsername(username: string) {
  return db
    .selectFrom("users")
    .selectAll()
    .where("username", "=", username)
    .executeTakeFirst();
}

export function createUser(user: {
  email: string;
  username: string;
  passwordHash: string;
}) {
  return db
    .insertInto("users")
    .values({
      email: user.email,
      username: user.username,
      password_hash: user.passwordHash,
    })
    .returning(["id", "email", "username"])
    .executeTakeFirstOrThrow();
}

const searchableUsername = sql<string>`lower(users.username)`;
const searchableFullName = sql<string>`lower(trim(coalesce(users.first_name, '') || ' ' || coalesce(users.last_name, '')))`;

export interface UserSearchOptions {
  query: string;
  limit: number;
  cursor?: { text: string; id: number } | undefined;
}

export interface UserSearchPage {
  users: Array<Author & { sort_key: string }>;
  hasMore: boolean;
}

function containsPattern(query: string) {
  const escaped = query
    .toLowerCase()
    .replaceAll("\\", "\\\\")
    .replaceAll("%", "\\%")
    .replaceAll("_", "\\_");
  return `%${escaped}%`;
}

export async function searchUsers({
  query,
  limit,
  cursor,
}: UserSearchOptions): Promise<UserSearchPage> {
  const pattern = containsPattern(query);

  let search = db
    .selectFrom("users")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select([...authorColumns, searchableUsername.as("sort_key")])
    .where((eb) =>
      eb.or([
        eb(searchableUsername, "like", pattern),
        eb(searchableFullName, "like", pattern),
      ]),
    );

  if (cursor) {
    search = search.where((eb) =>
      eb.or([
        eb(searchableUsername, ">", cursor.text),
        eb.and([
          eb(searchableUsername, "=", cursor.text),
          eb("users.id", ">", cursor.id),
        ]),
      ]),
    );
  }

  const rows = await search
    .orderBy(searchableUsername)
    .orderBy("users.id")
    .limit(limit + 1)
    .execute();

  return {
    users: rows
      .slice(0, limit)
      .map((row) => ({ ...toAuthor(row), sort_key: row.sort_key })),
    hasMore: rows.length > limit,
  };
}
