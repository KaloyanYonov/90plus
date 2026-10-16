import { Link } from "react-router";
import Avatar from "../Avatar";
import TeamCrest from "../TeamCrest";
import type { Comment } from "../../services/comments";
import { profileDisplayName } from "../../utils/profile";

interface CommentItemProps {
  comment: Comment;
  canDelete: boolean;
  isDeleting: boolean;
  isReply?: boolean;
  onReply: () => void;
  onDelete: () => void;
}

function CommentItem({
  comment,
  canDelete,
  isDeleting,
  isReply = false,
  onReply,
  onDelete,
}: CommentItemProps) {
  const displayName = profileDisplayName(comment.author);
  const { favoriteTeam } = comment.author;

  return (
    <article className="flex gap-3">
      <Avatar
        size={isReply ? "xs" : "sm"}
        name={displayName}
        pictureUrl={comment.author.profilePictureUrl}
      />

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-x-1.5 text-sm">
          <Link
            to={`/profile/${comment.author.id}`}
            className="max-w-full truncate font-semibold hover:underline"
          >
            {displayName}
          </Link>
          {favoriteTeam && (
            <span title={`Supports ${favoriteTeam.name}`}>
              <TeamCrest size="sm" team={favoriteTeam} />
            </span>
          )}
          <span className="truncate text-slate-500">
            @{comment.author.username}
          </span>
          <span aria-hidden="true" className="text-slate-400">
            &middot;
          </span>
          <time dateTime={comment.createdAt} className="text-slate-500">
            {new Date(comment.createdAt).toLocaleDateString()}
          </time>
        </header>

        <p className="mt-1 break-words whitespace-pre-line">
          {comment.content}
        </p>

        <div className="mt-1 -ml-2 flex items-center gap-1 text-xs font-semibold">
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
