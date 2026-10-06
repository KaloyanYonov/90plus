import Koa from "koa";
import Router from "@koa/router";

const app = new Koa();
const router = new Router();

router.get("/health", (ctx) => {
  ctx.body = { status: "ok" };
});

app.use(router.routes()).use(router.allowedMethods());

const port = Number(process.env.BACKEND_PORT);

app.listen(port, () => {
  console.log(`api listening on port ${port}`);
});
