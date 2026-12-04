export const up = async (knex) => {
  await knex.schema.createTable("notifications", (table) => {
    table.increments("id").primary();
    table
      .integer("recipient_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table
      .integer("actor_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table.text("type").notNullable();
    table.text("reaction").nullable();
    table
      .integer("post_id")
      .notNullable()
      .references("posts.id")
      .onDelete("CASCADE");
    table
      .integer("comment_id")
      .nullable()
      .references("comments.id")
      .onDelete("CASCADE");
    table.timestamp("read_at", { precision: 3 }).nullable();
    table
      .timestamp("created_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.index(["recipient_id", "created_at", "id"]);
  });

  await knex.raw(`
    ALTER TABLE notifications
    ADD CONSTRAINT notifications_type_check
    CHECK (type IN ('post_reaction', 'comment_reaction', 'comment', 'reply'))
  `);

  await knex.raw(`
    ALTER TABLE notifications
    ADD CONSTRAINT notifications_reaction_check
    CHECK (
      (type IN ('post_reaction', 'comment_reaction') AND reaction IN ('like', 'dislike'))
      OR (type IN ('comment', 'reply') AND reaction IS NULL)
    )
  `);

  await knex.raw(`
    ALTER TABLE notifications
    ADD CONSTRAINT notifications_not_self_check
    CHECK (recipient_id <> actor_id)
  `);

  await knex.raw(`
    CREATE UNIQUE INDEX notifications_source_unique
    ON notifications (type, actor_id, post_id, comment_id) NULLS NOT DISTINCT
  `);

  await knex.raw(`
    CREATE INDEX notifications_unread_index
    ON notifications (recipient_id) WHERE read_at IS NULL
  `);
};

export const down = async (knex) => {
  await knex.schema.dropTable("notifications");
};
