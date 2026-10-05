/**
 * Knex configuration. Postgres only; the connection string comes from DATABASE_URL.
 *
 * @type { Object.<string, import("knex").Knex.Config> }
 */
const config = {
  client: "pg",
  connection: process.env.DATABASE_URL,
  pool: {
    min: 2,
    max: 10,
  },
  migrations: {
    tableName: "knex_migrations",
  },
};

export default config;
