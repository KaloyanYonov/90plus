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

  useEffect(() => onPublish(feed.addPost), [onPublish, feed.addPost]);

  function handlePublish(post: Post) {
    feed.addPost(post);
  }

  function handleReactionsChange(postId: number, reactions: Reactions) {
    feed.updatePost(postId, (post) => ({ ...post, reactions }));
  }

  return (
    <section aria-label="Feed" className="-mt-8">
      <div
        role="tablist"
        aria-label="Feed filter"
        className="sticky top-0 z-10 -mx-5 flex border-b border-line bg-surface/85 px-5 backdrop-blur"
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

      <InlineComposer onPublish={handlePublish} />

      <Feed
        posts={feed.posts}
        isLoading={feed.isLoading}
        error={feed.error}
        hasMore={feed.hasMore}
        emptyMessage={emptyMessage}
        loadMore={feed.loadMore}
        retry={feed.retry}
        onReactionsChange={handleReactionsChange}
      />
    </section>
  );
}

export default FeedSection;
