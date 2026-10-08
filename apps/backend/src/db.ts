import { Kysely, PostgresDialect, type Generated } from "kysely";
import pg from "pg";

export interface UsersTable {
  id: Generated<number>;
  email: string;
  username: string;
  password_hash: string;
  created_at: Generated<Date>;
}

export interface Database {
  users: UsersTable;
  refresh_tokens: RefreshTokensTable;
}

export interface RefreshTokensTable {
  id: Generated<number>;
  created_at: Generated<Date>;
  valid_until: Date;
  revoked: Generated<boolean>;
  token_hash: string;
  user_id: number;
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
