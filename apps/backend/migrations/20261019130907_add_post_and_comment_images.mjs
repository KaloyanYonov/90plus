/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  for (const name of ["posts", "comments"]) {
    await knex.schema.alterTable(name, (table) => {
      table
        .specificType("images", "text[]")
        .notNullable()
        .defaultTo(knex.raw("'{}'::text[]"));
    });
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  for (const name of ["posts", "comments"]) {
    await knex.schema.alterTable(name, (table) => {
      table.dropColumn("images");
    });
  }
};
