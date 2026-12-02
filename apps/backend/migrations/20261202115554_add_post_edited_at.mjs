export const up = async (knex) => {
  await knex.schema.alterTable("posts", (table) => {
    table.timestamp("edited_at", { precision: 3 }).nullable();
  });
};

export const down = async (knex) => {
  await knex.schema.alterTable("posts", (table) => {
    table.dropColumn("edited_at");
  });
};
