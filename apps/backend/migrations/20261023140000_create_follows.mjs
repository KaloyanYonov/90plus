export const up = async (knex) => {
  await knex.schema.createTable("follows", (table) => {
    table
      .integer("follower_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table
      .integer("following_id")
      .notNullable()
      .references("users.id")
      .onDelete("CASCADE");
    table.primary(["follower_id", "following_id"]);
    table.index(["following_id", "follower_id"]);
    table.check("follower_id <> following_id");
  });
};

export const down = async (knex) => {
  await knex.schema.dropTable("follows");
};
