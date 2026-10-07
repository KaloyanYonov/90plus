import "./env.js";
import Koa from "koa";
import Router from "@koa/router";
import cors from "@koa/cors";
import bodyParser from "koa-bodyparser";
import { authRouter } from "./routes/auth.js";

const app = new Koa();
const router = new Router();

router.get("/health", (ctx) => {
  ctx.body = { status: "ok" };
});

app.use(cors({ origin: process.env.FRONTEND_URL ?? "" }));
app.use(bodyParser());
router.use(authRouter.routes());

app.use(router.routes()).use(router.allowedMethods());

const PORT = Number(process.env.BACKEND_PORT);

app.listen(PORT, () => {
  console.log(`api listening on port ${PORT}`);
});
