/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.createTable("post_images", (table) => {
    table
      .integer("post_id")
      .notNullable()
      .references("posts.id")
      .onDelete("CASCADE");
    table.text("public_id").notNullable();
    table.integer("position").notNullable();
    table.primary(["post_id", "position"]);
  });

  await knex.schema.createTable("comment_images", (table) => {
    table
      .integer("comment_id")
      .notNullable()
      .references("comments.id")
      .onDelete("CASCADE");
    table.text("public_id").notNullable();
    table.integer("position").notNullable();
    table.primary(["comment_id", "position"]);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.dropTable("comment_images");
  await knex.schema.dropTable("post_images");
};
