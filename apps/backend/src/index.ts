import "./env.js";
import Koa from "koa";
import Router from "@koa/router";

const app = new Koa();
const router = new Router();

router.get("/health", (ctx) => {
  ctx.body = { status: "ok" };
});

app.use(router.routes()).use(router.allowedMethods());

const PORT = Number(process.env.BACKEND_PORT);

app.listen(PORT, () => {
  console.log(`api listening on port ${PORT}`);
});
