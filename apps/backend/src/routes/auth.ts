import Router from "@koa/router";
import bcrypt from "bcryptjs";
import { registerSchema } from "../schemas/authSchemas.js";
import {
  createUser,
  findUserByEmail,
  findUserByUsername,
} from "../repositories/users.js";

export const authRouter = new Router();

authRouter.post("/register", async (ctx) => {
  const parsed = registerSchema.safeParse(ctx.request.body);
  if (!parsed.success) {
    ctx.status = 400;
    ctx.body = { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    return;
  }

  const { email, username, password } = parsed.data;

  if (await findUserByEmail(email)) {
    ctx.status = 409;
    ctx.body = { error: "Email already in use" };
    return;
  }

  if (await findUserByUsername(username)) {
    ctx.status = 409;
    ctx.body = { error: "Username already taken" };
    return;
  }

  const user = await createUser({
    email,
    username,
    passwordHash: await bcrypt.hash(password, 10),
  });

  ctx.status = 201;
  ctx.body = { user };
});
