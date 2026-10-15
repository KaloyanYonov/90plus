import CommentThread from "./CommentThread";
import LoadingStatus from "../LoadingStatus";
import type { Thread } from "../../hooks/useComments";
import type { Comment } from "../../services/comments";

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
}: CommentsSectionProps) {
  return (
    <section aria-label="Comments" className="mt-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Comments</h2>
        <button
          type="button"
          onClick={onAddComment}
          className="rounded bg-black px-4 py-2 text-sm font-medium text-white"
        >
          Add comment
        </button>
      </div>

      {comments.length === 0 &&
        (isLoading ? (
          <LoadingStatus
            message="Loading comments..."
            className="mt-6 text-slate-600"
          />
        ) : error ? (
          <p role="alert" className="mt-6 text-red-700">
            {error}
          </p>
        ) : (
          <p className="mt-6 text-slate-600">
            No comments yet. Be the first to comment.
          </p>
        ))}

      {comments.length > 0 && (
        <ul aria-label="Comment list" className="mt-6 flex flex-col gap-4">
          {comments.map((comment) => (
            <li key={comment.id}>
              <CommentThread
                comment={comment}
                thread={threads[comment.id]}
                deletingId={deletingId}
                canDelete={canDelete}
                onReply={onReply}
                onDelete={onDelete}
                onToggle={onToggleThread}
                onLoadMoreReplies={onLoadMoreReplies}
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
          className="mt-4 rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50"
        >
          Retry
        </button>
      )}

      {hasMore && !error && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={isLoading}
          className="mt-4 rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50"
        >
          Load more comments
        </button>
      )}
    </section>
  );
}

export default CommentsSection;
