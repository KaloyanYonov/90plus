import CommentItem from "./CommentItem";
import LoadingStatus from "../LoadingStatus";
import type { Thread } from "../../hooks/useComments";
import type { Comment } from "../../services/comments";

interface CommentThreadProps {
  comment: Comment;
  thread: Thread | undefined;
  deletingId: number | null;
  canDelete: (comment: Comment) => boolean;
  onReply: (comment: Comment) => void;
  onDelete: (comment: Comment) => void;
  onToggle: (comment: Comment) => void;
  onLoadMoreReplies: (comment: Comment) => void;
}

function CommentThread({
  comment,
  thread,
  deletingId,
  canDelete,
  onReply,
  onDelete,
  onToggle,
  onLoadMoreReplies,
}: CommentThreadProps) {
  const replyLabel =
    comment.replyCount === 1
      ? "Show 1 reply"
      : `Show ${comment.replyCount} replies`;

  return (
    <div className="flex flex-col gap-2">
      <CommentItem
        comment={comment}
        canDelete={canDelete(comment)}
        isDeleting={deletingId === comment.id}
        onReply={() => onReply(comment)}
        onDelete={() => onDelete(comment)}
      />

      {(comment.replyCount > 0 || thread) && (
        <button
          type="button"
          onClick={() => onToggle(comment)}
          className="w-fit pl-8 text-sm font-medium text-slate-600 hover:underline"
        >
          {thread ? "Hide replies" : replyLabel}
        </button>
      )}

      {thread && (
        <div className="flex flex-col gap-2 border-l border-slate-200 pl-8">
          {thread.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              canDelete={canDelete(reply)}
              isDeleting={deletingId === reply.id}
              onReply={() => onReply(reply)}
              onDelete={() => onDelete(reply)}
            />
          ))}

          {thread.isLoading && (
            <LoadingStatus
              message="Loading replies..."
              className="text-sm text-slate-600"
            />
          )}

          {thread.error && (
            <p role="alert" className="text-sm text-red-700">
              {thread.error}
            </p>
          )}

          {thread.nextCursor !== null && !thread.isLoading && (
            <button
              type="button"
              onClick={() => onLoadMoreReplies(comment)}
              className="w-fit rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
            >
              Load more replies
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default CommentThread;
