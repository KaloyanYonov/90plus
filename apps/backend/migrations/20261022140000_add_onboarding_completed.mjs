export const up = async (knex) => {
  await knex.schema.alterTable("users", (table) => {
    table.boolean("onboarding_completed").notNullable().defaultTo(true);
  });
  await knex.schema.alterTable("users", (table) => {
    table
      .boolean("onboarding_completed")
      .notNullable()
      .defaultTo(false)
      .alter();
  });
};

export const down = async (knex) => {
  await knex.schema.alterTable("users", (table) => {
    table.dropColumn("onboarding_completed");
  });
};
