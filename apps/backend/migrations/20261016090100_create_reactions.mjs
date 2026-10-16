/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.createTable("post_reactions", (table) => {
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
    table.text("type").notNullable();
    table
      .timestamp("created_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.primary(["post_id", "user_id"]);
    table.index(["post_id", "type"]);
  });

  await knex.raw(`
    ALTER TABLE post_reactions
    ADD CONSTRAINT post_reactions_type_check
    CHECK (type IN ('like', 'dislike'))
  `);

  await knex.schema.createTable("comment_reactions", (table) => {
    table
      .integer("comment_id")
      .notNullable()
      .references("comments.id")
      .onDelete("CASCADE");
    table
      .integer("user_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table.text("type").notNullable();
    table
      .timestamp("created_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.primary(["comment_id", "user_id"]);
    table.index(["comment_id", "type"]);
  });

  await knex.raw(`
    ALTER TABLE comment_reactions
    ADD CONSTRAINT comment_reactions_type_check
    CHECK (type IN ('like', 'dislike'))
  `);
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.dropTable("comment_reactions");
  await knex.schema.dropTable("post_reactions");
};
