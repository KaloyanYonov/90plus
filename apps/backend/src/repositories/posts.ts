import { db } from "../db.js";
import { authorColumns, toAuthor, type Author } from "./authors.js";
import { countCommentsByPostIds } from "./comments.js";

export interface PostTeam {
  id: number;
  name: string;
  short_name: string | null;
  tla: string | null;
  crest_url: string | null;
}

export interface Post {
  id: number;
  content: string;
  created_at: Date;
  author: Author;
  teams: PostTeam[];
  comment_count: number;
}

export interface CreatePostInput {
  userId: number;
  content: string;
  teamIds: number[];
}

export interface FeedOptions {
  limit: number;
  cursor?: { createdAt: Date; id: number } | undefined;
}

export interface FeedPage {
  posts: Post[];
  hasMore: boolean;
}

export async function createPost(input: CreatePostInput) {
  return db.transaction().execute(async (trx) => {
    const teams =
      input.teamIds.length === 0
        ? []
        : await trx
            .selectFrom("teams")
            .select(["id", "name", "short_name", "tla", "crest_url"])
            .where("id", "in", input.teamIds)
            .orderBy("name")
            .execute();
    if (teams.length !== input.teamIds.length) {
      return "teams-not-found" as const;
    }

    const post = await trx
      .insertInto("posts")
      .values({ user_id: input.userId, content: input.content })
      .returning(["id", "content", "created_at"])
      .executeTakeFirstOrThrow();

    if (teams.length > 0) {
      await trx
        .insertInto("post_teams")
        .values(teams.map((team) => ({ post_id: post.id, team_id: team.id })))
        .execute();
    }

    const author = await trx
      .selectFrom("users")
      .leftJoin(
        "teams as favorite_teams",
        "favorite_teams.id",
        "users.favorite_team_id",
      )
      .select(authorColumns)
      .where("users.id", "=", input.userId)
      .executeTakeFirstOrThrow();

    return {
      ...post,
      author: toAuthor(author),
      teams,
      comment_count: 0,
    } satisfies Post;
  });
}

export async function findPostById(postId: number): Promise<Post | undefined> {
  const row = await db
    .selectFrom("posts")
    .innerJoin("users", "users.id", "posts.user_id")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select([
      "posts.id as id",
      "posts.content as content",
      "posts.created_at as created_at",
      ...authorColumns,
    ])
    .where("posts.id", "=", postId)
    .executeTakeFirst();

  if (!row) return undefined;

  const [teamsByPost, commentCounts] = await Promise.all([
    findTeamsByPostIds([row.id]),
    countCommentsByPostIds([row.id]),
  ]);

  return {
    id: row.id,
    content: row.content,
    created_at: row.created_at,
    author: toAuthor(row),
    teams: teamsByPost.get(row.id) ?? [],
    comment_count: commentCounts.get(row.id) ?? 0,
  };
}

export function listGlobalFeed(options: FeedOptions) {
  return listFeed(undefined, options);
}

export function listTeamFeed(teamId: number, options: FeedOptions) {
  return listFeed(teamId, options);
}

async function listFeed(
  teamId: number | undefined,
  { limit, cursor }: FeedOptions,
): Promise<FeedPage> {
  let query = db
    .selectFrom("posts")
    .innerJoin("users", "users.id", "posts.user_id")
    .leftJoin(
      "teams as favorite_teams",
      "favorite_teams.id",
      "users.favorite_team_id",
    )
    .select([
      "posts.id as id",
      "posts.content as content",
      "posts.created_at as created_at",
      ...authorColumns,
    ]);

  if (teamId !== undefined) {
    query = query.where((eb) =>
      eb.exists(
        eb
          .selectFrom("post_teams")
          .select("post_teams.post_id")
          .whereRef("post_teams.post_id", "=", "posts.id")
          .where("post_teams.team_id", "=", teamId),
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

  const page = rows.slice(0, limit);
  const postIds = page.map((post) => post.id);
  const [teamsByPost, commentCounts] = await Promise.all([
    findTeamsByPostIds(postIds),
    countCommentsByPostIds(postIds),
  ]);

  return {
    posts: page.map((row) => ({
      id: row.id,
      content: row.content,
      created_at: row.created_at,
      author: toAuthor(row),
      teams: teamsByPost.get(row.id) ?? [],
      comment_count: commentCounts.get(row.id) ?? 0,
    })),
    hasMore: rows.length > limit,
  };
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
