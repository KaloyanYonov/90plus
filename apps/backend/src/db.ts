import { Kysely, PostgresDialect, type Generated } from "kysely";
import pg from "pg";
import type { NotificationType } from "./constants/notifications.js";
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
  onboarding_completed: Generated<boolean>;
  featured_badge_id: string | null;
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
  comments: CommentsTable;
  post_reactions: PostReactionsTable;
  comment_reactions: CommentReactionsTable;
  groups: GroupsTable;
  group_members: GroupMembersTable;
  follows: FollowsTable;
  predictions: PredictionsTable;
  user_badges: UserBadgesTable;
  notifications: NotificationsTable;
}

export interface NotificationsTable {
  id: Generated<number>;
  recipient_id: number;
  actor_id: number;
  type: NotificationType;
  reaction: ReactionType | null;
  post_id: number;
  comment_id: number | null;
  read_at: Date | null;
  created_at: Generated<Date>;
}

export interface UserBadgesTable {
  user_id: number;
  badge_id: string;
  price: number;
  purchased_at: Generated<Date>;
}

export interface PredictionsTable {
  id: Generated<number>;
  user_id: number;
  match_id: number;
  competition_code: string;
  home_team_id: number;
  away_team_id: number;
  kickoff_at: Date;
  predicted_home: number;
  predicted_away: number;
  actual_home: number | null;
  actual_away: number | null;
  points: number | null;
  settled_at: Date | null;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface FollowsTable {
  follower_id: number;
  following_id: number;
}

export interface GroupsTable {
  id: Generated<number>;
  name: string;
  description: Generated<string>;
  creator_id: number;
  created_at: Generated<Date>;
}

export interface GroupMembersTable {
  group_id: number;
  user_id: number;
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
  group_id: Generated<number | null>;
  user_id: number;
  content: string;
  images: Generated<string[]>;
  created_at: Generated<Date>;
  edited_at: Date | null;
}

export interface PostTeamsTable {
  post_id: number;
  team_id: number;
}

export interface CommentsTable {
  id: Generated<number>;
  post_id: number;
  user_id: number;
  parent_id: number | null;
  content: string;
  images: Generated<string[]>;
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
