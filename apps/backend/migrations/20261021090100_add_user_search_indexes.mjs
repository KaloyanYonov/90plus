const USERNAME = "lower(username)";
const FULL_NAME =
  "lower(trim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')))";

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.raw("create extension if not exists pg_trgm");
  await knex.raw(
    `create index users_username_trgm on users using gin ((${USERNAME}) gin_trgm_ops)`,
  );
  await knex.raw(
    `create index users_full_name_trgm on users using gin ((${FULL_NAME}) gin_trgm_ops)`,
  );
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.raw("drop index if exists users_full_name_trgm");
  await knex.raw("drop index if exists users_username_trgm");
};
