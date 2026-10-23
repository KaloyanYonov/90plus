import { useCallback, useEffect, useRef, useState } from "react";
import Button from "../Button";
import LoadingStatus from "../LoadingStatus";
import Modal from "../Modal";
import UserResultCard from "../search/UserResultCard";
import { fetchFollows, type FollowDirection } from "../../services/follows";
import type { UserSearchResult } from "../../services/users";

interface FollowListModalProps {
  userId: number;
  direction: FollowDirection;
  onClose: () => void;
}

function FollowListModal({ userId, direction, onClose }: FollowListModalProps) {
  const [users, setUsers] = useState<UserSearchResult[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);
  const title = direction === "followers" ? "Followers" : "Following";

  const loadPage = useCallback(
    (cursor: string | null) => {
      const request = ++latestRequest.current;
      return fetchFollows(userId, direction, cursor)
        .then((page) => {
          if (latestRequest.current !== request) return;
          setUsers((current) =>
            cursor ? [...current, ...page.users] : page.users,
          );
          setNextCursor(page.nextCursor);
          setError("");
        })
        .catch(() => {
          if (latestRequest.current !== request) return;
          setError("Could not load this list. Please try again.");
        })
        .finally(() => {
          if (latestRequest.current === request) setIsLoading(false);
        });
    },
    [userId, direction],
  );

  useEffect(() => {
    void loadPage(null);
    return () => {
      latestRequest.current += 1;
    };
  }, [loadPage]);

  function loadMore() {
    if (isLoading) return;
    setIsLoading(true);
    setError("");
    void loadPage(nextCursor);
  }

  return (
    <Modal
      title={title}
      isOpen
      compact
      scrollable
      onClose={onClose}
      actions={<Button onClick={onClose}>Close</Button>}
    >
      {users.length > 0 && (
        <ul aria-label={title} className="flex flex-col gap-3">
          {users.map((user) => (
            <li key={user.id}>
              <UserResultCard user={user} onClick={onClose} />
            </li>
          ))}
        </ul>
      )}
      {isLoading && (
        <LoadingStatus
          message="Loading..."
          className="mt-3 text-sm text-ink-soft"
        />
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {error}
        </p>
      )}
      {!isLoading && !error && users.length === 0 && (
        <p className="text-ink-soft">
          {direction === "followers"
            ? "No followers yet."
            : "Not following anyone yet."}
        </p>
      )}
      {!isLoading && (error || nextCursor !== null) && (
        <Button onClick={loadMore} className="mt-4">
          {error ? "Retry" : "Load more"}
        </Button>
      )}
    </Modal>
  );
}

export default FollowListModal;
