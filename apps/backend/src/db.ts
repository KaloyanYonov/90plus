import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";

// Placeholder until table types are added to this interface
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Database {}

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
