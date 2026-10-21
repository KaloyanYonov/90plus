import { useEffect, useState } from "react";
import { useParams } from "react-router";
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

  function publish(content: string, files: File[]) {
    return comments
      .publish(content, composer?.parentId ?? null, files)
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
    return <LoadingStatus message="Loading post..." />;
  }

  if (postError || !post) {
    return (
      <p role={postError ? "alert" : undefined}>
        {postError || "This post does not exist."}
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PostCard
        post={post}
        linkToPost={false}
        onReactionsChange={changePostReactions}
      />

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

      {composer && (
        <CommentModal
          replyingTo={composer.replyingTo}
          onClose={() => setComposer(null)}
          onPublish={publish}
        />
      )}
    </div>
  );
}

export default PostPage;
