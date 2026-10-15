import { db } from "../db.js";

export interface PostTeam {
  id: number;
  name: string;
  short_name: string | null;
  tla: string | null;
  crest_url: string | null;
}

export interface AuthorTeam {
  name: string;
  short_name: string | null;
  tla: string | null;
  crest_url: string | null;
}

export interface PostAuthor {
  id: number;
  username: string;
  first_name: string | null;
  last_name: string | null;
  profile_picture_url: string | null;
  favorite_team: AuthorTeam | null;
}

export interface Post {
  id: number;
  content: string;
  created_at: Date;
  author: PostAuthor;
  teams: PostTeam[];
}

interface AuthorRow {
  author_id: number;
  author_username: string;
  author_first_name: string | null;
  author_last_name: string | null;
  author_profile_picture_url: string | null;
  author_team_name: string | null;
  author_team_short_name: string | null;
  author_team_tla: string | null;
  author_team_crest_url: string | null;
}

const authorColumns = [
  "users.id as author_id",
  "users.username as author_username",
  "users.first_name as author_first_name",
  "users.last_name as author_last_name",
  "users.profile_picture_url as author_profile_picture_url",
  "favorite_teams.name as author_team_name",
  "favorite_teams.short_name as author_team_short_name",
  "favorite_teams.tla as author_team_tla",
  "favorite_teams.crest_url as author_team_crest_url",
] as const;

function toAuthor(row: AuthorRow): PostAuthor {
  return {
    id: row.author_id,
    username: row.author_username,
    first_name: row.author_first_name,
    last_name: row.author_last_name,
    profile_picture_url: row.author_profile_picture_url,
    favorite_team:
      row.author_team_name === null
        ? null
        : {
            name: row.author_team_name,
            short_name: row.author_team_short_name,
            tla: row.author_team_tla,
            crest_url: row.author_team_crest_url,
          },
  };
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

    return { ...post, author: toAuthor(author), teams } satisfies Post;
  });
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
  const teamsByPost = await findTeamsByPostIds(page.map((post) => post.id));

  return {
    posts: page.map((row) => ({
      id: row.id,
      content: row.content,
      created_at: row.created_at,
      author: toAuthor(row),
      teams: teamsByPost.get(row.id) ?? [],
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
