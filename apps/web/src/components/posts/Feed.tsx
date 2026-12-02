import { useEffect, useRef } from "react";
import Button from "../Button";
import PostCard from "./PostCard";
import type { Post } from "../../services/posts";
import type { Reactions } from "../../services/reactions";

interface FeedProps {
  canParticipate?: boolean;
  posts: Post[];
  isLoading: boolean;
  error: string;
  hasMore: boolean;
  emptyMessage: string;
  loadMore: () => void;
  retry: () => void;
  onReactionsChange: (postId: number, reactions: Reactions) => void;
  onPostUpdated: (post: Post) => void;
  onPostDeleted: (postId: number) => void;
}

function Feed({
  canParticipate = true,
  posts,
  isLoading,
  error,
  hasMore,
  emptyMessage,
  loadMore,
  retry,
  onReactionsChange,
  onPostUpdated,
  onPostDeleted,
}: FeedProps) {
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

  if (posts.length === 0) {
    if (isLoading) {
      return (
        <p role="status" className="mt-6 text-ink-soft">
          Loading the feed...
        </p>
      );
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
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="mt-1 flex flex-col gap-4 sm:mt-5">
      <ul aria-label="Posts" className="flex flex-col gap-4">
        {posts.map((post) => (
          <li key={post.id}>
            <PostCard
              post={post}
              canParticipate={canParticipate}
              onReactionsChange={onReactionsChange}
              onUpdated={onPostUpdated}
              onDeleted={onPostDeleted}
            />
          </li>
        ))}
      </ul>

      {isLoading && (
        <p role="status" className="text-sm text-ink-soft">
          Loading more posts...
        </p>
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
          Load more posts
        </Button>
      )}

      {!hasMore && !isLoading && !error && (
        <p className="py-6 text-center text-sm text-ink-faint">
          You are all caught up.
        </p>
      )}
    </div>
  );
}

export default Feed;
