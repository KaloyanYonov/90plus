import { useEffect, useState } from "react";
import Button from "../Button";
import Feed from "./Feed";
import InlineComposer from "./InlineComposer";
import { useComposer } from "../../hooks/useComposer";
import { useFeed } from "../../hooks/useFeed";
import type { FeedScope, Post } from "../../services/posts";
import type { Reactions } from "../../services/reactions";

const SCOPES: { value: FeedScope; label: string; empty: string }[] = [
  {
    value: "team",
    label: "My team",
    empty: "No posts about your team yet. Be the first to post.",
  },
  {
    value: "following",
    label: "Following",
    empty:
      "No posts yet from people you follow. Find people to follow in Search.",
  },
  {
    value: "global",
    label: "Everyone",
    empty: "No posts yet. Be the first to post.",
  },
];

function FeedSection() {
  const [scope, setScope] = useState<FeedScope>("team");
  const feed = useFeed(scope);
  const { onPublish } = useComposer();
  const emptyMessage = SCOPES.find((entry) => entry.value === scope)!.empty;

  useEffect(() => {
    if (scope === "following") return;
    return onPublish(feed.addPost);
  }, [onPublish, feed.addPost, scope]);

  function handlePublish(post: Post) {
    if (scope !== "following") feed.addPost(post);
  }

  function handleReactionsChange(postId: number, reactions: Reactions) {
    feed.updatePost(postId, (post) => ({ ...post, reactions }));
  }

  return (
    <section aria-label="Feed" className="min-w-0">
      <div className="sticky top-16 z-10 -mx-4 -mt-6 bg-surface/80 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-2 lg:-mt-8 lg:px-2 lg:pt-8">
        <div
          role="tablist"
          aria-label="Feed filter"
          className="flex gap-1 rounded-2xl border border-line bg-raised p-1"
        >
          {SCOPES.map((entry) => (
            <Button
              key={entry.value}
              variant="tab"
              role="tab"
              aria-selected={scope === entry.value}
              onClick={() => setScope(entry.value)}
              className="flex-1"
            >
              {entry.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-3 hidden sm:block">
        <InlineComposer onPublish={handlePublish} />
      </div>

      <Feed
        posts={feed.posts}
        isLoading={feed.isLoading}
        error={feed.error}
        hasMore={feed.hasMore}
        emptyMessage={emptyMessage}
        loadMore={feed.loadMore}
        retry={feed.retry}
        onReactionsChange={handleReactionsChange}
        onPostUpdated={(saved) => feed.updatePost(saved.id, () => saved)}
        onPostDeleted={feed.removePost}
      />
    </section>
  );
}

export default FeedSection;
