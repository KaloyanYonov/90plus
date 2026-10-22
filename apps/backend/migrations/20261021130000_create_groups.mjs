export const up = async (knex) => {
  await knex.schema.createTable("groups", (table) => {
    table.increments("id").primary();
    table.string("name", 100).notNullable();
    table.text("description").notNullable().defaultTo("");
    table
      .integer("creator_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table
      .timestamp("created_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
  });
  await knex.schema.createTable("group_members", (table) => {
    table
      .integer("group_id")
      .notNullable()
      .references("groups.id")
      .onDelete("CASCADE");
    table
      .integer("user_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table.primary(["group_id", "user_id"]);
    table.index(["user_id", "group_id"]);
  });
  await knex.schema.alterTable("posts", (table) => {
    table
      .integer("group_id")
      .nullable()
      .references("groups.id")
      .onDelete("CASCADE");
    table.index(["group_id", "created_at", "id"]);
  });
};

export const down = async (knex) => {
  await knex.schema.alterTable("posts", (table) => {
    table.dropColumn("group_id");
  });
  await knex.schema.dropTable("group_members");
  await knex.schema.dropTable("groups");
};
