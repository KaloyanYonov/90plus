import { config as loadEnv } from "dotenv";

loadEnv({ path: new URL("../../.env", import.meta.url) });

/**
 * Knex configuration. Postgres only; connection details come from the POSTGRES_* variables.
 *
 * @type { Object.<string, import("knex").Knex.Config> }
 */
const config = {
  client: "pg",
  connection: {
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  },
  pool: {
    min: 2,
    max: 10,
  },
  migrations: {
    tableName: "knex_migrations",
    directory: "./migrations",
    loadExtensions: [".mjs"],
  },
};

export default config;
