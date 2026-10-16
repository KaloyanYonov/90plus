import LoadingStatus from "../LoadingStatus";
import type { ReactNode } from "react";
import type { Thread } from "../../hooks/useComments";

interface CommentRepliesProps {
  thread: Thread | undefined;
  replyCount: number;
  isRoot: boolean;
  onToggle: () => void;
  onLoadMore: () => void;
  children: ReactNode;
}

function CommentReplies({
  thread,
  replyCount,
  isRoot,
  onToggle,
  onLoadMore,
  children,
}: CommentRepliesProps) {
  const isOpen = Boolean(thread);
  const replyLabel =
    replyCount === 1 ? "Show 1 reply" : `Show ${replyCount} replies`;

  return (
    <div className="flex">
      <div
        className={`flex ${isRoot ? "w-10" : "w-8"} shrink-0 justify-center`}
      >
        {isOpen && (
          <button
            type="button"
            aria-label="Collapse thread"
            onClick={onToggle}
            className="group flex w-4 justify-center pb-1"
          >
            <span className="w-0.5 rounded-full bg-slate-200 transition-colors group-hover:bg-emerald-600" />
          </button>
        )}
      </div>

      <div className={`min-w-0 flex-1 ${isRoot ? "pl-3" : "pl-2"}`}>
        <button
          type="button"
          onClick={onToggle}
          className="-ml-2 flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
        >
          <Chevron isOpen={isOpen} />
          {isOpen ? "Hide replies" : replyLabel}
        </button>

        {thread && thread.replies.length > 0 && (
          <ul aria-label="Replies" className="mt-2 flex flex-col gap-4">
            {children}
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
            onClick={onLoadMore}
            className="mt-2 -ml-2 rounded-full px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            Load more replies
          </button>
        )}
      </div>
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

export default CommentReplies;
