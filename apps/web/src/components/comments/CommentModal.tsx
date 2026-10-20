import ComposerModal from "../ComposerModal";
import { COMMENT_MAX_LENGTH } from "../../services/comments";

interface CommentModalProps {
  replyingTo: string | null;
  onClose: () => void;
  onPublish: (content: string, files: File[]) => Promise<unknown>;
}

function CommentModal({ replyingTo, onClose, onPublish }: CommentModalProps) {
  return (
    <ComposerModal
      compact
      title={replyingTo ? `Reply to ${replyingTo}` : "Add a comment"}
      label="Your comment"
      placeholder="Share your thoughts"
      submitLabel={replyingTo ? "Reply" : "Comment"}
      maxLength={COMMENT_MAX_LENGTH}
      initialValue={replyingTo ? `@${replyingTo} ` : ""}
      onClose={onClose}
      onSubmit={onPublish}
    />
  );
}

export default CommentModal;
