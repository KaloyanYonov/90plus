import CommentItem from "./CommentItem";
import CommentReplies from "./CommentReplies";
import type { Thread } from "../../hooks/useComments";
import type { Comment } from "../../services/comments";
import type { Reactions } from "../../services/reactions";

// Root comments sit at depth 0, so threads bottom out two replies deep.
const MAX_DEPTH = 2;

interface CommentThreadProps {
  canParticipate?: boolean;
  comment: Comment;
  threads: Record<number, Thread>;
  depth?: number;
  deletingId: number | null;
  canDelete: (comment: Comment) => boolean;
  onReply: (comment: Comment) => void;
  onDelete: (comment: Comment) => void;
  onToggle: (comment: Comment) => void;
  onLoadMoreReplies: (comment: Comment) => void;
  onReactionsChange: (commentId: number, reactions: Reactions) => void;
}

function CommentThread({
  canParticipate = true,
  comment,
  threads,
  depth = 0,
  deletingId,
  canDelete,
  onReply,
  onDelete,
  onToggle,
  onLoadMoreReplies,
  onReactionsChange,
}: CommentThreadProps) {
  const thread = threads[comment.id];
  const isRoot = depth === 0;

  return (
    <div className="flex flex-col">
      <CommentItem
        canParticipate={canParticipate}
        comment={comment}
        isReply={!isRoot}
        canDelete={canDelete(comment)}
        isDeleting={deletingId === comment.id}
        onReply={() => onReply(comment)}
        onDelete={() => onDelete(comment)}
        onReactionsChange={(reactions) =>
          onReactionsChange(comment.id, reactions)
        }
      />

      {depth < MAX_DEPTH && (comment.replyCount > 0 || thread) && (
        <CommentReplies
          thread={thread}
          replyCount={comment.replyCount}
          isRoot={isRoot}
          onToggle={() => onToggle(comment)}
          onLoadMore={() => onLoadMoreReplies(comment)}
        >
          {thread?.replies.map((reply) => (
            <li key={reply.id}>
              <CommentThread
                canParticipate={canParticipate}
                comment={reply}
                threads={threads}
                depth={depth + 1}
                deletingId={deletingId}
                canDelete={canDelete}
                onReply={onReply}
                onDelete={onDelete}
                onToggle={onToggle}
                onLoadMoreReplies={onLoadMoreReplies}
                onReactionsChange={onReactionsChange}
              />
            </li>
          ))}
        </CommentReplies>
      )}
    </div>
  );
}

export default CommentThread;
