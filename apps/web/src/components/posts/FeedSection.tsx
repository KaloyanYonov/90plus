import { useState } from "react";
import Button from "../Button";
import CreatePostModal from "./CreatePostModal";
import Feed from "./Feed";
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
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const feed = useFeed(scope);
  const emptyMessage = SCOPES.find((entry) => entry.value === scope)!.empty;

  function handlePublish(post: Post) {
    feed.addPost(post);
    setIsComposerOpen(false);
  }

  function handleReactionsChange(postId: number, reactions: Reactions) {
    feed.updatePost(postId, (post) => ({ ...post, reactions }));
  }

  return (
    <section aria-label="Feed" className="mt-6">
      <div
        role="tablist"
        aria-label="Feed filter"
        className="flex border-b border-line"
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

      <div className="flex justify-end border-b border-line py-3">
        <Button variant="primary" onClick={() => setIsComposerOpen(true)}>
          New post
        </Button>
      </div>

      {isComposerOpen && (
        <CreatePostModal
          onClose={() => setIsComposerOpen(false)}
          onPublish={handlePublish}
        />
      )}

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
