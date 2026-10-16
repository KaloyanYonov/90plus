import { useEffect, useRef } from "react";
import PostCard from "./PostCard";
import type { Post } from "../../services/posts";
import type { Reactions } from "../../services/reactions";

interface FeedProps {
  posts: Post[];
  isLoading: boolean;
  error: string;
  hasMore: boolean;
  emptyMessage: string;
  loadMore: () => void;
  retry: () => void;
  onReactionsChange: (postId: number, reactions: Reactions) => void;
}

function Feed({
  posts,
  isLoading,
  error,
  hasMore,
  emptyMessage,
  loadMore,
  retry,
  onReactionsChange,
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
        <p role="status" className="mt-6 text-slate-600">
          Loading the feed...
        </p>
      );
    }
    if (error) {
      return (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-red-700">
            {error}
          </p>
          <button
            type="button"
            onClick={retry}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
          >
            Retry
          </button>
        </div>
      );
    }
    return <p className="mt-6 text-slate-600">{emptyMessage}</p>;
  }

  return (
    <div className="mt-6 flex flex-col gap-4">
      <ul aria-label="Posts" className="flex flex-col gap-4">
        {posts.map((post) => (
          <li key={post.id}>
            <PostCard post={post} onReactionsChange={onReactionsChange} />
          </li>
        ))}
      </ul>

      {isLoading && (
        <p role="status" className="text-sm text-slate-600">
          Loading more posts...
        </p>
      )}

      {error && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
          <button
            type="button"
            onClick={retry}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
          >
            Retry
          </button>
        </div>
      )}

      {showSentinel && (
        <button
          ref={sentinelRef}
          type="button"
          onClick={loadMore}
          disabled={isLoading}
          className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50"
        >
          Load more posts
        </button>
      )}

      {!hasMore && !isLoading && !error && (
        <p className="text-sm text-slate-500">You are all caught up.</p>
      )}
    </div>
  );
}

export default Feed;
