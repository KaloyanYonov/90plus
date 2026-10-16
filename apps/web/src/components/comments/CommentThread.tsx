import CommentItem from "./CommentItem";
import LoadingStatus from "../LoadingStatus";
import type { Thread } from "../../hooks/useComments";
import type { Comment } from "../../services/comments";

// Root comments sit at depth 0, so threads bottom out two replies deep.
const MAX_DEPTH = 2;

interface CommentThreadProps {
  comment: Comment;
  threads: Record<number, Thread>;
  depth?: number;
  deletingId: number | null;
  canDelete: (comment: Comment) => boolean;
  onReply: (comment: Comment) => void;
  onDelete: (comment: Comment) => void;
  onToggle: (comment: Comment) => void;
  onLoadMoreReplies: (comment: Comment) => void;
}

function CommentThread({
  comment,
  threads,
  depth = 0,
  deletingId,
  canDelete,
  onReply,
  onDelete,
  onToggle,
  onLoadMoreReplies,
}: CommentThreadProps) {
  const thread = threads[comment.id];
  const isOpen = Boolean(thread);
  const isRoot = depth === 0;
  const replyLabel =
    comment.replyCount === 1
      ? "Show 1 reply"
      : `Show ${comment.replyCount} replies`;

  return (
    <div className="flex flex-col">
      <CommentItem
        comment={comment}
        isReply={!isRoot}
        canDelete={canDelete(comment)}
        isDeleting={deletingId === comment.id}
        onReply={() => onReply(comment)}
        onDelete={() => onDelete(comment)}
      />

      {depth < MAX_DEPTH && (comment.replyCount > 0 || thread) && (
        // The gutter lines replies up under their parent's avatar, and the depth cap keeps it from running off-screen.
        <div className="flex">
          <div
            className={`flex ${isRoot ? "w-10" : "w-8"} shrink-0 justify-center`}
          >
            {isOpen && (
              <button
                type="button"
                aria-label="Collapse thread"
                onClick={() => onToggle(comment)}
                className="group flex w-4 justify-center pb-1"
              >
                <span className="w-0.5 rounded-full bg-slate-200 transition-colors group-hover:bg-emerald-600" />
              </button>
            )}
          </div>

          <div className={`min-w-0 flex-1 ${isRoot ? "pl-3" : "pl-2"}`}>
            <button
              type="button"
              onClick={() => onToggle(comment)}
              className="-ml-2 flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <Chevron isOpen={isOpen} />
              {isOpen ? "Hide replies" : replyLabel}
            </button>

            {thread && thread.replies.length > 0 && (
              <ul aria-label="Replies" className="mt-2 flex flex-col gap-4">
                {thread.replies.map((reply) => (
                  <li key={reply.id}>
                    <CommentThread
                      comment={reply}
                      threads={threads}
                      depth={depth + 1}
                      deletingId={deletingId}
                      canDelete={canDelete}
                      onReply={onReply}
                      onDelete={onDelete}
                      onToggle={onToggle}
                      onLoadMoreReplies={onLoadMoreReplies}
                    />
                  </li>
                ))}
              </ul>
            )}

            {thread?.isLoading && (
              <LoadingStatus
                message="Loading replies..."
                className="mt-2 text-sm text-slate-600"
              />
            )}

            {thread?.error && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {thread.error}
              </p>
            )}

            {thread && thread.nextCursor !== null && !thread.isLoading && (
              <button
                type="button"
                onClick={() => onLoadMoreReplies(comment)}
                className="mt-2 -ml-2 rounded-full px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                Load more replies
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Chevron({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
    </svg>
  );
}

export default CommentThread;
