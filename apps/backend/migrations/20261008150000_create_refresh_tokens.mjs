/** @param { import("knex").Knex } knex */
export const up = async (knex) => {
  await knex.schema.alterTable("refresh_tokens", (table) => {
    table.renameColumn("expires_at", "valid_until");
    table.boolean("revoked").notNullable().defaultTo(false);
  });
};

/** @param { import("knex").Knex } knex */
export const down = async (knex) => {
  await knex.schema.alterTable("refresh_tokens", (table) => {
    table.dropColumn("revoked");
    table.renameColumn("valid_until", "expires_at");
  });
};
