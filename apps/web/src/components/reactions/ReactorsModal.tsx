import { useEffect, useState } from "react";
import Avatar from "../Avatar";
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
      actions={
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
        >
          Close
        </button>
      }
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
          className="mt-3 text-sm text-slate-600"
        />
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {users.length === 0 && !isLoading && !error && (
        <p className="text-slate-600">{EMPTY[type]}</p>
      )}

      {nextCursor !== null && !isLoading && (
        <button
          type="button"
          onClick={loadMore}
          className="mt-4 rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
        >
          Load more
        </button>
      )}
    </Modal>
  );
}

export default ReactorsModal;
