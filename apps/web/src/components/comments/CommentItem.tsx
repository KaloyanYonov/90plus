import Avatar from "../Avatar";
import CommentAuthorInfo from "./CommentAuthorInfo";
import ReactionBar from "../reactions/ReactionBar";
import type { Comment } from "../../services/comments";
import type { Reactions } from "../../services/reactions";
import { profileDisplayName } from "../../utils/profile";

interface CommentItemProps {
  comment: Comment;
  canDelete: boolean;
  isDeleting: boolean;
  isReply?: boolean;
  onReply: () => void;
  onDelete: () => void;
  onReactionsChange: (reactions: Reactions) => void;
}

function CommentItem({
  comment,
  canDelete,
  isDeleting,
  isReply = false,
  onReply,
  onDelete,
  onReactionsChange,
}: CommentItemProps) {
  const displayName = profileDisplayName(comment.author);

  return (
    <article className="flex gap-3">
      <Avatar
        size={isReply ? "xs" : "sm"}
        name={displayName}
        pictureUrl={comment.author.profilePictureUrl}
      />

      <div className="min-w-0 flex-1">
        <CommentAuthorInfo
          author={comment.author}
          displayName={displayName}
          createdAt={comment.createdAt}
        />

        <p className="mt-1 break-words whitespace-pre-line">
          {comment.content}
        </p>

        <div className="mt-1 -ml-2 flex items-center gap-1 text-xs font-semibold">
          <ReactionBar
            target="comments"
            id={comment.id}
            reactions={comment.reactions}
            size="sm"
            onChange={onReactionsChange}
          />
          <button
            type="button"
            onClick={onReply}
            className="rounded-full px-2 py-1 text-slate-600 hover:bg-slate-200/70"
          >
            Reply
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={isDeleting}
              aria-busy={isDeleting}
              className="rounded-full px-2 py-1 text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default CommentItem;
