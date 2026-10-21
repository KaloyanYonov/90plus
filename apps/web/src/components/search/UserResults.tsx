import { useEffect, useRef } from "react";
import Button from "../Button";
import LoadingStatus from "../LoadingStatus";
import UserResultCard from "./UserResultCard";
import { USER_SEARCH_MIN_LENGTH } from "../../services/users";
import type { UserSearchResult } from "../../services/users";

interface UserResultsProps {
  users: UserSearchResult[];
  query: string;
  isSearching: boolean;
  isLoading: boolean;
  error: string;
  hasMore: boolean;
  loadMore: () => void;
  retry: () => void;
}

function UserResults({
  users,
  query,
  isSearching,
  isLoading,
  error,
  hasMore,
  loadMore,
  retry,
}: UserResultsProps) {
  const sentinelRef = useRef<HTMLButtonElement>(null);
  const showSentinel = hasMore && !error;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMore();
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, showSentinel]);

  if (!isSearching) {
    return (
      <p className="mt-5 rounded-2xl border border-dashed border-line px-6 py-12 text-center text-ink-soft">
        Type at least {USER_SEARCH_MIN_LENGTH} characters to find people by
        their name or username.
      </p>
    );
  }

  if (users.length === 0) {
    if (isLoading) {
      return <LoadingStatus message="Searching..." className="mt-6" />;
    }
    if (error) {
      return (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-red-400">
            {error}
          </p>
          <Button size="sm" onClick={retry}>
            Retry
          </Button>
        </div>
      );
    }
    return (
      <p className="mt-5 rounded-2xl border border-dashed border-line px-6 py-12 text-center text-ink-soft">
        No people match "{query}".
      </p>
    );
  }

  return (
    <div className="mt-5 flex flex-col gap-4">
      <ul aria-label="People" className="flex flex-col gap-3">
        {users.map((user) => (
          <li key={user.id}>
            <UserResultCard user={user} />
          </li>
        ))}
      </ul>

      {isLoading && (
        <LoadingStatus
          message="Loading more people..."
          className="text-sm text-ink-soft"
        />
      )}

      {error && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
          <Button size="sm" onClick={retry}>
            Retry
          </Button>
        </div>
      )}

      {showSentinel && (
        <Button ref={sentinelRef} onClick={loadMore} disabled={isLoading}>
          Load more people
        </Button>
      )}
    </div>
  );
}

export default UserResults;
