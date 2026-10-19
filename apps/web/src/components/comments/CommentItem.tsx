import Avatar from "../Avatar";
import Button from "../Button";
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
          <Button variant="ghost" size="xs" onClick={onReply}>
            Reply
          </Button>
          {canDelete && (
            <Button
              variant="danger"
              size="xs"
              onClick={onDelete}
              disabled={isDeleting}
              aria-busy={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export default CommentItem;
