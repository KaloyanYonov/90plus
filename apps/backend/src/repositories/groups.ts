import { db } from "../db.js";
import { authorColumns, toAuthor } from "./authors.js";

function selectGroups(viewerId: number) {
  return db
    .selectFrom("groups")
    .selectAll("groups")
    .select((eb) => [
      eb
        .selectFrom("group_members")
        .select(eb.fn.countAll<number>().as("count"))
        .whereRef("group_members.group_id", "=", "groups.id")
        .as("memberCount"),
      eb
        .exists(
          eb
            .selectFrom("group_members")
            .select("user_id")
            .whereRef("group_id", "=", "groups.id")
            .where("user_id", "=", viewerId),
        )
        .as("isMember"),
    ]);
}

type GroupRow = Awaited<
  ReturnType<ReturnType<typeof selectGroups>["execute"]>
>[number];

function toGroup(row: GroupRow, viewerId: number) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    creatorId: row.creator_id,
    memberCount: Number(row.memberCount),
    isMember: row.isMember,
    isCreator: row.creator_id === viewerId,
  };
}

export async function listGroups(viewerId: number) {
  return (
    await selectGroups(viewerId).orderBy("groups.id", "desc").execute()
  ).map((row) => toGroup(row, viewerId));
}

export async function findGroup(groupId: number, viewerId: number) {
  const row = await selectGroups(viewerId)
    .where("groups.id", "=", groupId)
    .executeTakeFirst();
  return row && toGroup(row, viewerId);
}

export async function createGroup(
  userId: number,
  name: string,
  description: string,
) {
  const id = await db.transaction().execute(async (trx) => {
    const group = await trx
      .insertInto("groups")
      .values({ name, description, creator_id: userId })
      .returning("id")
      .executeTakeFirstOrThrow();
    await trx
      .insertInto("group_members")
      .values({ group_id: group.id, user_id: userId })
      .execute();
    return group.id;
  });
  return findGroup(id, userId);
}

export async function updateGroup(
  groupId: number,
  viewerId: number,
  name: string,
  description: string,
) {
  await db
    .updateTable("groups")
    .set({ name, description })
    .where("id", "=", groupId)
    .execute();
  return findGroup(groupId, viewerId);
}

export async function listGroupImages(groupId: number) {
  const [posts, comments] = await Promise.all([
    db
      .selectFrom("posts")
      .select("images")
      .where("group_id", "=", groupId)
      .execute(),
    db
      .selectFrom("comments")
      .innerJoin("posts", "posts.id", "comments.post_id")
      .select("comments.images")
      .where("posts.group_id", "=", groupId)
      .execute(),
  ]);
  return [...posts, ...comments].flatMap((row) => row.images);
}

export async function deleteGroup(groupId: number) {
  await db.deleteFrom("groups").where("id", "=", groupId).execute();
}

export function findMembership(groupId: number, userId: number) {
  return db
    .selectFrom("group_members")
    .selectAll()
    .where("group_id", "=", groupId)
    .where("user_id", "=", userId)
    .executeTakeFirst();
}

export async function addMember(groupId: number, userId: number) {
  await db
    .insertInto("group_members")
    .values({ group_id: groupId, user_id: userId })
    .onConflict((oc) => oc.columns(["group_id", "user_id"]).doNothing())
    .execute();
}

export async function removeMember(groupId: number, userId: number) {
  await db
    .deleteFrom("group_members")
    .where("group_id", "=", groupId)
    .where("user_id", "=", userId)
    .execute();
}

export async function listMembers(groupId: number) {
  const rows = await db
    .selectFrom("group_members")
    .innerJoin("users", "users.id", "group_members.user_id")
    .innerJoin("groups", "groups.id", "group_members.group_id")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select(authorColumns)
    .where("group_members.group_id", "=", groupId)
    .orderBy((eb) => eb("users.id", "=", eb.ref("groups.creator_id")), "desc")
    .orderBy("users.username")
    .execute();
  return rows.map(toAuthor);
}
