import type { Transaction } from "kysely";
import { db, type Database } from "../db.js";
import { authorColumns, toAuthor, type Author } from "./authors.js";
import { countCommentsByPostIds } from "./comments.js";
import {
  emptyReactionSummary,
  summarizePostReactions,
  type ReactionSummary,
} from "./reactions.js";

export interface PostTeam {
  id: number;
  name: string;
  short_name: string | null;
  tla: string | null;
  crest_url: string | null;
}

export interface Post {
  id: number;
  group_id: number | null;
  content: string;
  created_at: Date;
  edited_at: Date | null;
  author: Author;
  teams: PostTeam[];
  images: string[];
  comment_count: number;
  reactions: ReactionSummary;
}

export interface CreatePostInput {
  userId: number;
  groupId?: number;
  content: string;
  teamIds: number[];
  images: string[];
}

export interface FeedOptions {
  viewerId: number;
  limit: number;
  cursor?: { createdAt: Date; id: number } | undefined;
}

export interface FeedPage {
  posts: Post[];
  hasMore: boolean;
}

export interface LikedPostsPage {
  posts: (Post & { liked_at: Date })[];
  hasMore: boolean;
}

interface FeedFilter {
  teamId?: number;
  groupId?: number;
  authorId?: number;
  followingOnly?: boolean;
}

const postColumns = [
  "posts.id as id",
  "posts.group_id as group_id",
  "posts.content as content",
  "posts.images as images",
  "posts.created_at as created_at",
  "posts.edited_at as edited_at",
] as const;

function selectPosts() {
  return db
    .selectFrom("posts")
    .innerJoin("users", "users.id", "posts.user_id")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select([...postColumns, ...authorColumns]);
}

type PostRow = Awaited<
  ReturnType<ReturnType<typeof selectPosts>["execute"]>
>[number];

export interface UpdatePostInput {
  content: string;
  teamIds: number[];
}

async function teamsExist(trx: Transaction<Database>, teamIds: number[]) {
  if (teamIds.length === 0) return true;
  const teams = await trx
    .selectFrom("teams")
    .select("id")
    .where("id", "in", teamIds)
    .execute();
  return teams.length === teamIds.length;
}

export async function createPost(
  input: CreatePostInput,
): Promise<Post | "teams-not-found"> {
  const postId = await db.transaction().execute(async (trx) => {
    if (!(await teamsExist(trx, input.teamIds))) {
      return "teams-not-found" as const;
    }

    const post = await trx
      .insertInto("posts")
      .values({
        user_id: input.userId,
        group_id: input.groupId ?? null,
        content: input.content,
        images: input.images,
      })
      .returning("id")
      .executeTakeFirstOrThrow();

    if (input.teamIds.length > 0) {
      await trx
        .insertInto("post_teams")
        .values(
          input.teamIds.map((teamId) => ({
            post_id: post.id,
            team_id: teamId,
          })),
        )
        .execute();
    }

    return post.id;
  });

  if (postId === "teams-not-found") return postId;
  return loadPost(postId, input.userId);
}

export async function findPostById(
  postId: number,
  viewerId: number,
): Promise<Post | undefined> {
  const rows = await selectPosts().where("posts.id", "=", postId).execute();
  const [post] = await hydratePosts(rows, viewerId);
  return post;
}

export async function findEditablePost(postId: number, userId: number) {
  const post = await db
    .selectFrom("posts")
    .select(["user_id", "group_id", "images"])
    .where("id", "=", postId)
    .executeTakeFirst();

  if (!post) return "not-found" as const;
  if (post.user_id !== userId) return "forbidden" as const;
  return { groupId: post.group_id, images: post.images };
}

export async function updatePost(
  postId: number,
  viewerId: number,
  input: UpdatePostInput,
): Promise<Post | "teams-not-found"> {
  const result = await db.transaction().execute(async (trx) => {
    if (!(await teamsExist(trx, input.teamIds))) {
      return "teams-not-found" as const;
    }

    await trx
      .updateTable("posts")
      .set({ content: input.content, edited_at: new Date() })
      .where("id", "=", postId)
      .execute();

    await trx.deleteFrom("post_teams").where("post_id", "=", postId).execute();
    if (input.teamIds.length > 0) {
      await trx
        .insertInto("post_teams")
        .values(
          input.teamIds.map((teamId) => ({ post_id: postId, team_id: teamId })),
        )
        .execute();
    }

    return "updated" as const;
  });

  if (result === "teams-not-found") return result;
  return loadPost(postId, viewerId);
}

export async function listPostImages(postId: number) {
  const [posts, comments] = await Promise.all([
    db.selectFrom("posts").select("images").where("id", "=", postId).execute(),
    db
      .selectFrom("comments")
      .select("images")
      .where("post_id", "=", postId)
      .execute(),
  ]);
  return [...posts, ...comments].flatMap((row) => row.images);
}

export async function deletePost(postId: number) {
  await db.deleteFrom("posts").where("id", "=", postId).execute();
}

export function listGlobalFeed(options: FeedOptions) {
  return listFeed({}, options);
}

export function listTeamFeed(teamId: number, options: FeedOptions) {
  return listFeed({ teamId }, options);
}

export function listGroupFeed(groupId: number, options: FeedOptions) {
  return listFeed({ groupId }, options);
}

export function listFollowingFeed(options: FeedOptions) {
  return listFeed({ followingOnly: true }, options);
}

export function listUserPosts(authorId: number, options: FeedOptions) {
  return listFeed({ authorId }, options);
}

export async function listLikedPosts(
  userId: number,
  { viewerId, limit, cursor }: FeedOptions,
): Promise<LikedPostsPage> {
  let query = selectPosts()
    .innerJoin("post_reactions", "post_reactions.post_id", "posts.id")
    .select("post_reactions.created_at as liked_at")
    .where("post_reactions.user_id", "=", userId)
    .where("post_reactions.type", "=", "like")
    .where("posts.group_id", "is", null);

  if (cursor) {
    query = query.where((eb) =>
      eb.or([
        eb("post_reactions.created_at", "<", cursor.createdAt),
        eb.and([
          eb("post_reactions.created_at", "=", cursor.createdAt),
          eb("posts.id", "<", cursor.id),
        ]),
      ]),
    );
  }

  const rows = await query
    .orderBy("post_reactions.created_at", "desc")
    .orderBy("posts.id", "desc")
    .limit(limit + 1)
    .execute();
  const pageRows = rows.slice(0, limit);
  const posts = await hydratePosts(pageRows, viewerId);

  return {
    posts: posts.map((post, index) => ({
      ...post,
      liked_at: pageRows[index]!.liked_at,
    })),
    hasMore: rows.length > limit,
  };
}

async function listFeed(
  { teamId, groupId, authorId, followingOnly = false }: FeedFilter,
  { viewerId, limit, cursor }: FeedOptions,
): Promise<FeedPage> {
  let query =
    groupId === undefined
      ? selectPosts().where("posts.group_id", "is", null)
      : selectPosts().where("posts.group_id", "=", groupId);

  if (authorId !== undefined) {
    query = query.where("posts.user_id", "=", authorId);
  }

  if (followingOnly) {
    query = query.where((eb) =>
      eb.exists(
        eb
          .selectFrom("follows")
          .select("following_id")
          .where("follower_id", "=", viewerId)
          .whereRef("following_id", "=", "posts.user_id"),
      ),
    );
  }

  if (teamId !== undefined) {
    query = query.where((eb) =>
      eb.exists(
        eb
          .selectFrom("post_teams")
          .select("post_teams.post_id")
          .where("post_teams.team_id", "=", teamId)
          .whereRef("post_teams.post_id", "=", "posts.id"),
      ),
    );
  }

  if (cursor) {
    query = query.where((eb) =>
      eb.or([
        eb("posts.created_at", "<", cursor.createdAt),
        eb.and([
          eb("posts.created_at", "=", cursor.createdAt),
          eb("posts.id", "<", cursor.id),
        ]),
      ]),
    );
  }

  const rows = await query
    .orderBy("posts.created_at", "desc")
    .orderBy("posts.id", "desc")
    .limit(limit + 1)
    .execute();

  return {
    posts: await hydratePosts(rows.slice(0, limit), viewerId),
    hasMore: rows.length > limit,
  };
}

async function loadPost(postId: number, viewerId: number): Promise<Post> {
  const post = await findPostById(postId, viewerId);
  if (!post) throw new Error(`Post ${postId} vanished right after writing it`);
  return post;
}

async function hydratePosts(
  rows: PostRow[],
  viewerId: number,
): Promise<Post[]> {
  if (rows.length === 0) return [];

  const postIds = rows.map((row) => row.id);
  const [teamsByPost, commentCounts, reactions] = await Promise.all([
    findTeamsByPostIds(postIds),
    countCommentsByPostIds(postIds),
    summarizePostReactions(postIds, viewerId),
  ]);

  return rows.map((row) => ({
    id: row.id,
    group_id: row.group_id,
    content: row.content,
    created_at: row.created_at,
    edited_at: row.edited_at,
    author: toAuthor(row),
    teams: teamsByPost.get(row.id) ?? [],
    images: row.images,
    comment_count: commentCounts.get(row.id) ?? 0,
    reactions: reactions.get(row.id) ?? emptyReactionSummary(),
  }));
}

async function findTeamsByPostIds(postIds: number[]) {
  const teamsByPost = new Map<number, PostTeam[]>();
  if (postIds.length === 0) return teamsByPost;

  const rows = await db
    .selectFrom("post_teams")
    .innerJoin("teams", "teams.id", "post_teams.team_id")
    .select([
      "post_teams.post_id as post_id",
      "teams.id as id",
      "teams.name as name",
      "teams.short_name as short_name",
      "teams.tla as tla",
      "teams.crest_url as crest_url",
    ])
    .where("post_teams.post_id", "in", postIds)
    .orderBy("teams.name")
    .execute();

  for (const { post_id, ...team } of rows) {
    const teams = teamsByPost.get(post_id);
    if (teams) {
      teams.push(team);
    } else {
      teamsByPost.set(post_id, [team]);
    }
  }

  return teamsByPost;
}
