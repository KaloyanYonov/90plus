/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.alterTable("users", (table) => {
    table.text("first_name");
    table.text("last_name");
    table
      .integer("favorite_team_id")
      .references("id")
      .inTable("teams")
      .onDelete("SET NULL");
    table.text("profile_picture_url");
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.alterTable("users", (table) => {
    table.dropColumn("profile_picture_url");
    table.dropColumn("favorite_team_id");
    table.dropColumn("last_name");
    table.dropColumn("first_name");
  });
};
