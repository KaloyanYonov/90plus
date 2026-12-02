import { useEffect, useState } from "react";
import Button from "../Button";
import Feed from "../posts/Feed";
import { useComposer } from "../../hooks/useComposer";
import { useFeed } from "../../hooks/useFeed";
import { userFeedScope, type ProfileFeedTab } from "../../services/posts";
import type { Reactions } from "../../services/reactions";

interface ProfileActivityProps {
  userId: number;
  username: string;
  isOwnProfile: boolean;
  className?: string;
}

const TABS: { value: ProfileFeedTab; label: string }[] = [
  { value: "posts", label: "Posts" },
  { value: "likes", label: "Likes" },
];

function emptyMessage(
  tab: ProfileFeedTab,
  username: string,
  isOwnProfile: boolean,
) {
  if (tab === "posts") {
    return isOwnProfile
      ? "You haven't posted yet."
      : `@${username} hasn't posted yet.`;
  }
  return isOwnProfile
    ? "You haven't liked any posts yet."
    : `@${username} hasn't liked any posts yet.`;
}

function ProfileActivity({
  userId,
  username,
  isOwnProfile,
  className = "",
}: ProfileActivityProps) {
  const [tab, setTab] = useState<ProfileFeedTab>("posts");
  const feed = useFeed(userFeedScope(userId, tab));
  const { onPublish } = useComposer();
  const showsOwnPosts = isOwnProfile && tab === "posts";

  useEffect(() => {
    if (!showsOwnPosts) return;
    return onPublish(feed.addPost);
  }, [onPublish, feed.addPost, showsOwnPosts]);

  function handleReactionsChange(postId: number, reactions: Reactions) {
    feed.updatePost(postId, (post) => ({ ...post, reactions }));
  }

  return (
    <section aria-label="Activity" className={`min-w-0 ${className}`}>
      <div
        role="tablist"
        aria-label="Profile activity"
        className="mb-3 flex gap-1 rounded-2xl border border-line bg-raised p-1 sm:mb-0"
      >
        {TABS.map((entry) => (
          <Button
            key={entry.value}
            variant="tab"
            role="tab"
            aria-selected={tab === entry.value}
            onClick={() => setTab(entry.value)}
            className="flex-1"
          >
            {entry.label}
          </Button>
        ))}
      </div>

      <Feed
        posts={feed.posts}
        isLoading={feed.isLoading}
        error={feed.error}
        hasMore={feed.hasMore}
        emptyMessage={emptyMessage(tab, username, isOwnProfile)}
        loadMore={feed.loadMore}
        retry={feed.retry}
        onReactionsChange={handleReactionsChange}
        onPostUpdated={(saved) => feed.updatePost(saved.id, () => saved)}
        onPostDeleted={feed.removePost}
      />
    </section>
  );
}

export default ProfileActivity;
