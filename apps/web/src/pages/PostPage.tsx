import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import CommentModal from "../components/comments/CommentModal";
import CommentsSection from "../components/comments/CommentsSection";
import LoadingStatus from "../components/LoadingStatus";
import PostCard from "../components/posts/PostCard";
import { useComments } from "../hooks/useComments";
import type { Comment } from "../services/comments";
import { fetchPost, type Post } from "../services/posts";
import type { Reactions } from "../services/reactions";
import { fetchCurrentUser } from "../services/users";

interface Composer {
  parentId: number | null;
  replyingTo: string | null;
}

function PostPage() {
  const { id } = useParams();
  const postId = /^[1-9]\d*$/.test(id ?? "") ? Number(id) : null;

  const [post, setPost] = useState<Post | null>(null);
  const [viewerId, setViewerId] = useState<number | null>(null);
  const [isLoadingPost, setIsLoadingPost] = useState(postId !== null);
  const [postError, setPostError] = useState("");
  const [composer, setComposer] = useState<Composer | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const comments = useComments(postId);

  useEffect(() => {
    if (postId === null) return;
    Promise.all([fetchPost(postId), fetchCurrentUser()])
      .then(([loaded, user]) => {
        setPost(loaded);
        setViewerId(user.id);
        setIsLoadingPost(false);
      })
      .catch(() => {
        setPostError("Could not load this post. Please reload to try again.");
        setIsLoadingPost(false);
      });
  }, [postId]);

  function changeCommentCount(delta: number) {
    setPost(
      (current) =>
        current && {
          ...current,
          commentCount: Math.max(current.commentCount + delta, 0),
        },
    );
  }

  function publish(content: string) {
    return comments
      .publish(content, composer?.parentId ?? null)
      .then(() => changeCommentCount(1));
  }

  function remove(comment: Comment) {
    setDeleteError("");
    comments
      .remove(comment)
      .then((removed) => changeCommentCount(-removed))
      .catch((cause: Error) => setDeleteError(cause.message));
  }

  function canDelete(comment: Comment) {
    if (viewerId === null || post === null) return false;
    return viewerId === comment.author.id || viewerId === post.author.id;
  }

  function changePostReactions(postId: number, reactions: Reactions) {
    setPost((current) =>
      current && current.id === postId ? { ...current, reactions } : current,
    );
  }

  function changeCommentReactions(commentId: number, reactions: Reactions) {
    comments.updateComment(commentId, (comment) => ({
      ...comment,
      reactions,
    }));
  }

  if (isLoadingPost) {
    return <LoadingStatus message="Loading post..." className="p-6" />;
  }

  if (postError || !post) {
    return (
      <main className="p-6">
        <p role={postError ? "alert" : undefined}>
          {postError || "This post does not exist."}
        </p>
        <Link to="/dashboard" className="mt-4 inline-block underline">
          Dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="mx-auto max-w-2xl px-5 py-8">
        <Link to="/dashboard" className="text-sm underline">
          Dashboard
        </Link>

        <div className="mt-4">
          <PostCard
            post={post}
            linkToPost={false}
            onReactionsChange={changePostReactions}
          />
        </div>

        <CommentsSection
          comments={comments.comments}
          threads={comments.threads}
          isLoading={comments.isLoading}
          error={comments.error}
          deleteError={deleteError}
          hasMore={comments.hasMore}
          deletingId={comments.deletingId}
          canDelete={canDelete}
          onAddComment={() => setComposer({ parentId: null, replyingTo: null })}
          onReply={(comment) =>
            setComposer({
              parentId: comment.id,
              replyingTo: comment.author.username,
            })
          }
          onDelete={remove}
          onToggleThread={comments.toggleThread}
          onLoadMoreReplies={comments.loadMoreReplies}
          onLoadMore={comments.loadMore}
          onRetry={comments.retry}
          onReactionsChange={changeCommentReactions}
        />
      </div>

      {composer && (
        <CommentModal
          replyingTo={composer.replyingTo}
          onClose={() => setComposer(null)}
          onPublish={publish}
        />
      )}
    </main>
  );
}

export default PostPage;
