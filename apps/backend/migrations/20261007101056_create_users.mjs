/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.createTable("users", (table) => {
    table.increments("id");
    table.text("email").notNullable().unique();
    table.text("username").notNullable();
    table.text("password_hash").notNullable();
    table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
  });

  // Added this because for example Kalo and kalo must be the same user (I think)
  await knex.raw(
    "create unique index users_username_lower_unique on users (lower(username))",
  );
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.dropTable("users");
};
