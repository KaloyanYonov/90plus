import type { Updateable } from "kysely";
import { db } from "../db.js";
import type { UsersTable } from "../db.js";
import { findTeamById } from "./teams.js";

type ProfileUpdate = Updateable<
  Pick<
    UsersTable,
    | "first_name"
    | "last_name"
    | "bio"
    | "profile_picture_url"
    | "favorite_team_id"
  >
>;

export function findUserById(id: number) {
  return db
    .selectFrom("users")
    .select(["id", "email", "username"])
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

export function findProfileById(id: number) {
  return db
    .selectFrom("users")
    .leftJoin("teams", "teams.id", "users.favorite_team_id")
    .select([
      "users.id as id",
      "users.username as username",
      "users.first_name as first_name",
      "users.last_name as last_name",
      "users.bio as bio",
      "users.profile_picture_url as profile_picture_url",
      "teams.id as team_id",
      "teams.name as team_name",
      "teams.short_name as team_short_name",
      "teams.tla as team_tla",
      "teams.crest_url as team_crest_url",
    ])
    .where("users.id", "=", id)
    .executeTakeFirst();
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
