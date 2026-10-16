import CommentThread from "./CommentThread";
import LoadingStatus from "../LoadingStatus";
import type { Thread } from "../../hooks/useComments";
import type { Comment } from "../../services/comments";
import type { Reactions } from "../../services/reactions";

interface CommentsSectionProps {
  comments: Comment[];
  threads: Record<number, Thread>;
  isLoading: boolean;
  error: string;
  deleteError: string;
  hasMore: boolean;
  deletingId: number | null;
  canDelete: (comment: Comment) => boolean;
  onAddComment: () => void;
  onReply: (comment: Comment) => void;
  onDelete: (comment: Comment) => void;
  onToggleThread: (comment: Comment) => void;
  onLoadMoreReplies: (comment: Comment) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onReactionsChange: (commentId: number, reactions: Reactions) => void;
}

function CommentsSection({
  comments,
  threads,
  isLoading,
  error,
  deleteError,
  hasMore,
  deletingId,
  canDelete,
  onAddComment,
  onReply,
  onDelete,
  onToggleThread,
  onLoadMoreReplies,
  onLoadMore,
  onRetry,
  onReactionsChange,
}: CommentsSectionProps) {
  return (
    <section
      aria-label="Comments"
      className="mt-4 rounded border border-slate-200 bg-white p-4"
    >
      <h2 className="text-base font-semibold">Comments</h2>

      <button
        type="button"
        onClick={onAddComment}
        className="mt-3 w-full rounded-full border border-slate-300 px-4 py-2 text-left text-sm text-slate-500 hover:border-slate-400 hover:bg-slate-50"
      >
        Add comment
      </button>

      {comments.length === 0 &&
        (isLoading ? (
          <LoadingStatus
            message="Loading comments..."
            className="mt-4 text-sm text-slate-600"
          />
        ) : error ? (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            No comments yet. Be the first to comment.
          </p>
        ))}

      {comments.length > 0 && (
        <ul aria-label="Comment list" className="mt-5 flex flex-col gap-6">
          {comments.map((comment) => (
            <li key={comment.id}>
              <CommentThread
                comment={comment}
                threads={threads}
                deletingId={deletingId}
                canDelete={canDelete}
                onReply={onReply}
                onDelete={onDelete}
                onToggle={onToggleThread}
                onLoadMoreReplies={onLoadMoreReplies}
                onReactionsChange={onReactionsChange}
              />
            </li>
          ))}
        </ul>
      )}

      {deleteError && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {deleteError}
        </p>
      )}

      {error && comments.length > 0 && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {error && (
        <button
          type="button"
          onClick={onRetry}
          disabled={isLoading}
          className="mt-4 rounded-full border border-slate-300 px-4 py-1.5 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50"
        >
          Retry
        </button>
      )}

      {hasMore && !error && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={isLoading}
          className="mt-4 rounded-full border border-slate-300 px-4 py-1.5 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50"
        >
          Load more comments
        </button>
      )}
    </section>
  );
}

export default CommentsSection;
