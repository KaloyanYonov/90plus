/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.createTable("posts", (table) => {
    table.increments("id").primary();
    table
      .integer("user_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table.text("content").notNullable();
    table
      .timestamp("created_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.index(["created_at", "id"]);
    table.index(["user_id", "created_at", "id"]);
  });

  await knex.schema.createTable("post_teams", (table) => {
    table
      .integer("post_id")
      .notNullable()
      .references("posts.id")
      .onDelete("CASCADE");
    table
      .integer("team_id")
      .notNullable()
      .references("teams.id")
      .onDelete("CASCADE");
    table.primary(["post_id", "team_id"]);
    table.index(["team_id", "post_id"]);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.dropTable("post_teams");
  await knex.schema.dropTable("posts");
};
