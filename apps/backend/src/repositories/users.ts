import { db } from "../db.js";

export function findUserById(id: number) {
  return db
    .selectFrom("users")
    .select([
      "id",
      "email",
      "username",
      "onboarded",
      "first_name",
      "last_name",
      "favorite_team_id",
      "profile_picture_url",
    ])
    .where("id", "=", id)
    .executeTakeFirst();
}

export function findTeamById(id: number) {
  return db
    .selectFrom("teams")
    .select("id")
    .where("id", "=", id)
    .executeTakeFirst();
}

export function updateUserOnboarding(
  id: number,
  profile: {
    firstName: string;
    lastName: string;
    favoriteTeamId: number;
    profilePictureUrl: string | null;
  },
) {
  return db
    .updateTable("users")
    .set({
      first_name: profile.firstName,
      last_name: profile.lastName,
      favorite_team_id: profile.favoriteTeamId,
      profile_picture_url: profile.profilePictureUrl,
      onboarded: true,
    })
    .where("id", "=", id)
    .where("onboarded", "=", false)
    .returning([
      "id",
      "email",
      "username",
      "onboarded",
      "first_name",
      "last_name",
      "favorite_team_id",
      "profile_picture_url",
    ])
    .executeTakeFirst();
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
