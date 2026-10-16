/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.createTable("comments", (table) => {
    table.increments("id").primary();
    table
      .integer("post_id")
      .notNullable()
      .references("posts.id")
      .onDelete("CASCADE");
    table
      .integer("user_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table.integer("parent_id").references("comments.id").onDelete("CASCADE");
    table.text("content").notNullable();
    table
      .timestamp("created_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.index(["post_id", "created_at", "id"]);
    table.index(["parent_id", "created_at", "id"]);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.dropTable("comments");
};
