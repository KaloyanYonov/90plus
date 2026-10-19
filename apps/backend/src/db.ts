import { Kysely, PostgresDialect, type Generated } from "kysely";
import pg from "pg";
import type { ReactionType } from "./constants/reactions.js";

export interface UsersTable {
  id: Generated<number>;
  email: string;
  username: string;
  password_hash: string;
  first_name: string | null;
  last_name: string | null;
  bio: string | null;
  favorite_team_id: number | null;
  profile_picture_url: string | null;
  cover_picture_url: string | null;
  created_at: Generated<Date>;
}

export interface Database {
  users: UsersTable;
  refresh_tokens: RefreshTokensTable;
  leagues: LeaguesTable;
  teams: TeamsTable;
  team_leagues: TeamLeaguesTable;
  posts: PostsTable;
  post_teams: PostTeamsTable;
  post_images: PostImagesTable;
  comments: CommentsTable;
  comment_images: CommentImagesTable;
  post_reactions: PostReactionsTable;
  comment_reactions: CommentReactionsTable;
}

export interface LeaguesTable {
  id: Generated<number>;
  external_id: number;
  name: string;
  code: string;
  country: string | null;
  crest_url: string | null;
}

export interface TeamsTable {
  id: Generated<number>;
  external_id: number;
  name: string;
  short_name: string | null;
  tla: string | null;
  crest_url: string | null;
}

export interface TeamLeaguesTable {
  team_id: number;
  league_id: number;
  season: number;
}

export interface RefreshTokensTable {
  id: Generated<number>;
  created_at: Generated<Date>;
  valid_until: Date;
  revoked: Generated<boolean>;
  token_hash: string;
  user_id: number;
}

export interface PostsTable {
  id: Generated<number>;
  user_id: number;
  content: string;
  created_at: Generated<Date>;
}

export interface PostTeamsTable {
  post_id: number;
  team_id: number;
}

export interface PostImagesTable {
  post_id: number;
  public_id: string;
  position: number;
}

export interface CommentImagesTable {
  comment_id: number;
  public_id: string;
  position: number;
}

export interface CommentsTable {
  id: Generated<number>;
  post_id: number;
  user_id: number;
  parent_id: number | null;
  content: string;
  created_at: Generated<Date>;
}

export interface PostReactionsTable {
  post_id: number;
  user_id: number;
  type: ReactionType;
  created_at: Generated<Date>;
}

export interface CommentReactionsTable {
  comment_id: number;
  user_id: number;
  type: ReactionType;
  created_at: Generated<Date>;
}

export const db = new Kysely<Database>({
  dialect: new PostgresDialect({
    pool: new pg.Pool({
      host: process.env.POSTGRES_HOST,
      port: Number(process.env.POSTGRES_PORT),
      user: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.POSTGRES_DB,
      min: 2,
      max: 10,
    }),
  }),
});
