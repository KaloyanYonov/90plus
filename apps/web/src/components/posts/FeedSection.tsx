import { useState } from "react";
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
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 pb-3">
        <div role="group" aria-label="Feed filter" className="flex gap-2">
          {SCOPES.map((entry) => (
            <button
              key={entry.value}
              type="button"
              aria-pressed={scope === entry.value}
              onClick={() => setScope(entry.value)}
              className={`rounded px-3 py-1.5 text-sm font-medium ${
                scope === entry.value
                  ? "bg-black text-white"
                  : "border border-slate-300 bg-white hover:bg-slate-100"
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setIsComposerOpen(true)}
          className="ml-auto rounded bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
        >
          New post
        </button>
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
