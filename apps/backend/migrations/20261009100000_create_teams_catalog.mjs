/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async (knex) => {
  await knex.schema.createTable("leagues", (table) => {
    table.increments("id").primary();
    table.integer("external_id").notNullable().unique();
    table.text("name").notNullable();
    table.text("code").notNullable().unique();
    table.text("country");
    table.text("crest_url");
  });

  await knex.schema.createTable("teams", (table) => {
    table.increments("id").primary();
    table.integer("external_id").notNullable().unique();
    table.text("name").notNullable();
    table.text("short_name");
    table.text("tla");
    table.text("crest_url");
  });

  await knex.schema.createTable("team_leagues", (table) => {
    table
      .integer("team_id")
      .notNullable()
      .references("teams.id")
      .onDelete("CASCADE");
    table
      .integer("league_id")
      .notNullable()
      .references("leagues.id")
      .onDelete("CASCADE");
    table.integer("season").notNullable();
    table.primary(["team_id", "league_id", "season"]);
    table.index(["league_id", "season"]);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async (knex) => {
  await knex.schema.dropTable("team_leagues");
  await knex.schema.dropTable("teams");
  await knex.schema.dropTable("leagues");
};
