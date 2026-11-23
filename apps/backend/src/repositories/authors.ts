export interface AuthorTeam {
  id: number;
  name: string;
  short_name: string | null;
  tla: string | null;
  crest_url: string | null;
}

export interface Author {
  id: number;
  username: string;
  first_name: string | null;
  last_name: string | null;
  profile_picture_url: string | null;
  featured_badge_id: string | null;
  favorite_team: AuthorTeam | null;
}

interface AuthorRow {
  author_id: number;
  author_username: string;
  author_first_name: string | null;
  author_last_name: string | null;
  author_profile_picture_url: string | null;
  author_featured_badge_id: string | null;
  author_team_id: number | null;
  author_team_name: string | null;
  author_team_short_name: string | null;
  author_team_tla: string | null;
  author_team_crest_url: string | null;
}

export const authorColumns = [
  "users.id as author_id",
  "users.username as author_username",
  "users.first_name as author_first_name",
  "users.last_name as author_last_name",
  "users.profile_picture_url as author_profile_picture_url",
  "users.featured_badge_id as author_featured_badge_id",
  "favorite_teams.id as author_team_id",
  "favorite_teams.name as author_team_name",
  "favorite_teams.short_name as author_team_short_name",
  "favorite_teams.tla as author_team_tla",
  "favorite_teams.crest_url as author_team_crest_url",
] as const;

export function toAuthor(row: AuthorRow): Author {
  return {
    id: row.author_id,
    username: row.author_username,
    first_name: row.author_first_name,
    last_name: row.author_last_name,
    profile_picture_url: row.author_profile_picture_url,
    featured_badge_id: row.author_featured_badge_id,
    favorite_team:
      row.author_team_id === null || row.author_team_name === null
        ? null
        : {
            id: row.author_team_id,
            name: row.author_team_name,
            short_name: row.author_team_short_name,
            tla: row.author_team_tla,
            crest_url: row.author_team_crest_url,
          },
  };
}
