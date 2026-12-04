import type { NotificationType } from "../constants/notifications.js";
import type { ReactionType } from "../constants/reactions.js";

export interface NotificationDraft {
  recipient_id: number;
  actor_id: number;
  type: NotificationType;
  reaction: ReactionType | null;
  post_id: number;
  comment_id: number | null;
}

interface ReactionEvent {
  actorId: number;
  authorId: number;
  postId: number;
  commentId: number | null;
  reaction: ReactionType;
}

interface CommentEvent {
  actorId: number;
  postAuthorId: number;
  parentAuthorId: number | null;
  postId: number;
  commentId: number;
}

export function reactionNotification(
  event: ReactionEvent,
): NotificationDraft | null {
  if (event.actorId === event.authorId) return null;

  return {
    recipient_id: event.authorId,
    actor_id: event.actorId,
    type: event.commentId === null ? "post_reaction" : "comment_reaction",
    reaction: event.reaction,
    post_id: event.postId,
    comment_id: event.commentId,
  };
}

export function commentNotifications(event: CommentEvent): NotificationDraft[] {
  const drafts: NotificationDraft[] = [];
  const base = {
    actor_id: event.actorId,
    reaction: null,
    post_id: event.postId,
    comment_id: event.commentId,
  };

  if (event.parentAuthorId !== null && event.parentAuthorId !== event.actorId) {
    drafts.push({ ...base, recipient_id: event.parentAuthorId, type: "reply" });
  }

  if (
    event.postAuthorId !== event.actorId &&
    event.postAuthorId !== event.parentAuthorId
  ) {
    drafts.push({ ...base, recipient_id: event.postAuthorId, type: "comment" });
  }

  return drafts;
}
