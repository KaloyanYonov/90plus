/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.createTable("predictions", (table) => {
    table.increments("id").primary();
    table
      .integer("user_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table.integer("match_id").notNullable();
    table.string("competition_code", 10).notNullable();
    table.integer("home_team_id").notNullable().references("teams.id");
    table.integer("away_team_id").notNullable().references("teams.id");
    table.timestamp("kickoff_at", { precision: 3 }).notNullable();
    table.smallint("predicted_home").notNullable();
    table.smallint("predicted_away").notNullable();
    table.smallint("actual_home");
    table.smallint("actual_away");
    table.smallint("points");
    table.timestamp("settled_at", { precision: 3 });
    table
      .timestamp("created_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
    table
      .timestamp("updated_at", { precision: 3 })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.unique(["user_id", "match_id"]);
    table.index(["user_id", "kickoff_at"]);
    table.check(
      "predicted_home between 0 and 20 and predicted_away between 0 and 20",
    );
  });

  await knex.raw(
    "create index predictions_unsettled_idx on predictions (kickoff_at, match_id) where settled_at is null",
  );
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.dropTable("predictions");
};
