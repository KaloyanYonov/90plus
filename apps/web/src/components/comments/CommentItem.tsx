import Avatar from "../Avatar";
import PostAuthorInfo from "../posts/PostAuthorInfo";
import type { Comment } from "../../services/comments";
import { profileDisplayName } from "../../utils/profile";

interface CommentItemProps {
  comment: Comment;
  canDelete: boolean;
  isDeleting: boolean;
  onReply: () => void;
  onDelete: () => void;
}

function CommentItem({
  comment,
  canDelete,
  isDeleting,
  onReply,
  onDelete,
}: CommentItemProps) {
  const displayName = profileDisplayName(comment.author);

  return (
    <article className="rounded border border-slate-200 bg-white p-3">
      <header className="flex items-center gap-3">
        <Avatar
          size="sm"
          name={displayName}
          pictureUrl={comment.author.profilePictureUrl}
        />
        <PostAuthorInfo author={comment.author} displayName={displayName} />
        <time
          dateTime={comment.createdAt}
          className="shrink-0 text-xs text-slate-500"
        >
          {new Date(comment.createdAt).toLocaleDateString()}
        </time>
      </header>

      <p className="mt-2 break-words whitespace-pre-line">{comment.content}</p>

      <div className="mt-2 flex items-center gap-3 text-sm">
        <button
          type="button"
          onClick={onReply}
          className="font-medium text-slate-600 hover:underline"
        >
          Reply
        </button>
        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            disabled={isDeleting}
            aria-busy={isDeleting}
            className="font-medium text-red-700 hover:underline disabled:opacity-50"
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        )}
      </div>
    </article>
  );
}

export default CommentItem;
