import type { Middleware } from "koa";
import { db } from "../db.js";
import { findMembership } from "../repositories/groups.js";
import { idParamSchema } from "../schemas/params.js";

export const requireGroupParticipation: Middleware = async (ctx, next) => {
  const isComment = ctx.params.commentId !== undefined;
  const id = idParamSchema.safeParse(
    isComment ? ctx.params.commentId : ctx.params.postId,
  );
  if (!id.success) {
    await next();
    return;
  }
  const post = isComment
    ? await db
        .selectFrom("comments")
        .innerJoin("posts", "posts.id", "comments.post_id")
        .select("posts.group_id")
        .where("comments.id", "=", id.data)
        .executeTakeFirst()
    : await db
        .selectFrom("posts")
        .select("group_id")
        .where("id", "=", id.data)
        .executeTakeFirst();
  if (
    post?.group_id != null &&
    !(await findMembership(post.group_id, ctx.state.userId))
  ) {
    ctx.status = 403;
    ctx.body = { error: "Join this group to participate" };
    return;
  }
  await next();
};
