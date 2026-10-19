import { useEffect, useState } from "react";
import Avatar from "../Avatar";
import Button from "../Button";
import LoadingStatus from "../LoadingStatus";
import Modal from "../Modal";
import PostAuthorInfo from "../posts/PostAuthorInfo";
import type { PostAuthor } from "../../services/posts";
import {
  fetchReactors,
  type ReactionTarget,
  type ReactionType,
} from "../../services/reactions";
import { profileDisplayName } from "../../utils/profile";

interface ReactorsModalProps {
  target: ReactionTarget;
  id: number;
  type: ReactionType;
  onClose: () => void;
}

const TITLES: Record<ReactionType, string> = {
  like: "Liked by",
  dislike: "Disliked by",
};

const EMPTY: Record<ReactionType, string> = {
  like: "Nobody has liked this yet.",
  dislike: "Nobody has disliked this yet.",
};

function ReactorsModal({ target, id, type, onClose }: ReactorsModalProps) {
  const [users, setUsers] = useState<PostAuthor[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchReactors(target, id, type, null)
      .then((page) => {
        setUsers(page.users);
        setNextCursor(page.nextCursor);
        setIsLoading(false);
      })
      .catch((cause: Error) => {
        setError(cause.message);
        setIsLoading(false);
      });
  }, [id, target, type]);

  function loadMore() {
    setIsLoading(true);
    setError("");
    fetchReactors(target, id, type, nextCursor)
      .then((page) => {
        setUsers((current) => [...current, ...page.users]);
        setNextCursor(page.nextCursor);
        setIsLoading(false);
      })
      .catch((cause: Error) => {
        setError(cause.message);
        setIsLoading(false);
      });
  }

  return (
    <Modal
      title={TITLES[type]}
      isOpen
      compact
      onClose={onClose}
      actions={<Button onClick={onClose}>Close</Button>}
    >
      {users.length > 0 && (
        <ul aria-label={TITLES[type]} className="flex flex-col gap-3">
          {users.map((user) => (
            <li key={user.id} className="flex items-center gap-3">
              <Avatar
                size="sm"
                name={profileDisplayName(user)}
                pictureUrl={user.profilePictureUrl}
              />
              <PostAuthorInfo
                author={user}
                displayName={profileDisplayName(user)}
              />
            </li>
          ))}
        </ul>
      )}

      {isLoading && (
        <LoadingStatus
          message={users.length === 0 ? "Loading..." : "Loading more..."}
          className="mt-3 text-sm text-ink-soft"
        />
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {users.length === 0 && !isLoading && !error && (
        <p className="text-ink-soft">{EMPTY[type]}</p>
      )}

      {nextCursor !== null && !isLoading && (
        <Button onClick={loadMore} className="mt-4">
          Load more
        </Button>
      )}
    </Modal>
  );
}

export default ReactorsModal;
