/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.createTable("user_badges", (table) => {
    table
      .integer("user_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table.string("badge_id", 50).notNullable();
    table.integer("price").notNullable();
    table
      .timestamp("purchased_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.primary(["user_id", "badge_id"]);
    table.check("price >= 0");
  });

  await knex.schema.alterTable("users", (table) => {
    table.string("featured_badge_id", 50);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.alterTable("users", (table) => {
    table.dropColumn("featured_badge_id");
  });
  await knex.schema.dropTable("user_badges");
};
