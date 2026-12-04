import "./env.js";
import Koa from "koa";
import Router from "@koa/router";
import cors from "@koa/cors";
import bodyParser from "koa-bodyparser";
import { authRouter } from "./routes/auth.js";
import { commentsRouter } from "./routes/comments.js";
import { imagesRouter } from "./routes/images.js";
import { postsRouter } from "./routes/posts.js";
import { reactionsRouter } from "./routes/reactions.js";
import { teamsRouter } from "./routes/teams.js";
import { usersRouter } from "./routes/users.js";
import { groupsRouter } from "./routes/groups.js";
import { followsRouter } from "./routes/follows.js";
import { predictionsRouter } from "./routes/predictions.js";
import { badgesRouter } from "./routes/badges.js";
import { notificationsRouter } from "./routes/notifications.js";
import { cookiesAreSecure } from "./utils/cookies.js";

export const app = new Koa();
app.proxy = cookiesAreSecure();
const router = new Router();

router.get("/health", (ctx) => {
  ctx.body = { status: "ok" };
});

app.use(cors({ origin: process.env.FRONTEND_URL ?? "", credentials: true }));
app.use(bodyParser());
router.use(authRouter.routes());
router.use(teamsRouter.routes());
router.use(usersRouter.routes());
router.use(imagesRouter.routes());
router.use(postsRouter.routes());
router.use(commentsRouter.routes());
router.use(reactionsRouter.routes());
router.use(groupsRouter.routes());
router.use(followsRouter.routes());
router.use(predictionsRouter.routes());
router.use(badgesRouter.routes());
router.use(notificationsRouter.routes());

app.use(router.routes()).use(router.allowedMethods());
