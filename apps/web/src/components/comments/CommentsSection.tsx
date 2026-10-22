import Button from "../Button";
import CommentThread from "./CommentThread";
import LoadingStatus from "../LoadingStatus";
import type { Thread } from "../../hooks/useComments";
import type { Comment } from "../../services/comments";
import type { Reactions } from "../../services/reactions";

interface CommentsSectionProps {
  canParticipate?: boolean;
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
  canParticipate = true,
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
      className="mt-4 rounded-2xl border border-line bg-raised p-4 sm:p-5"
    >
      <h2 className="text-lg font-semibold">Comments</h2>

      <button
        type="button"
        disabled={!canParticipate}
        onClick={onAddComment}
        className="mt-3 w-full cursor-pointer rounded-xl border border-line bg-midnight px-4 py-3 text-left text-sm text-ink-faint transition hover:border-brand-500/60 hover:text-ink-soft"
      >
        Add comment
      </button>

      {comments.length === 0 &&
        (isLoading ? (
          <LoadingStatus
            message="Loading comments..."
            className="mt-4 text-sm text-ink-soft"
          />
        ) : error ? (
          <p role="alert" className="mt-4 text-sm text-red-400">
            {error}
          </p>
        ) : (
          <p className="mt-4 text-sm text-ink-soft">
            No comments yet. Be the first to comment.
          </p>
        ))}

      {comments.length > 0 && (
        <ul aria-label="Comment list" className="mt-5 flex flex-col gap-6">
          {comments.map((comment) => (
            <li key={comment.id}>
              <CommentThread
                canParticipate={canParticipate}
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
        <p role="alert" className="mt-4 text-sm text-red-400">
          {deleteError}
        </p>
      )}

      {error && comments.length > 0 && (
        <p role="alert" className="mt-4 text-sm text-red-400">
          {error}
        </p>
      )}

      {error && (
        <Button
          size="sm"
          onClick={onRetry}
          disabled={isLoading}
          className="mt-4"
        >
          Retry
        </Button>
      )}

      {hasMore && !error && (
        <Button
          size="sm"
          onClick={onLoadMore}
          disabled={isLoading}
          className="mt-4"
        >
          Load more comments
        </Button>
      )}
    </section>
  );
}

export default CommentsSection;
