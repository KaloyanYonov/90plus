import { Link } from "react-router";
import Avatar from "../Avatar";
import ImageGrid from "../ImageGrid";
import PostActions from "./PostActions";
import PostAuthorInfo from "./PostAuthorInfo";
import ReactionBar from "../reactions/ReactionBar";
import CommentIcon from "../icons/CommentIcon";
import { useViewer } from "../../hooks/useViewer";
import type { Post } from "../../services/posts";
import type { Reactions } from "../../services/reactions";
import { profileDisplayName } from "../../utils/profile";

interface PostCardProps {
  canParticipate?: boolean;
  post: Post;
  linkToPost?: boolean;
  onReactionsChange: (postId: number, reactions: Reactions) => void;
  onUpdated: (post: Post) => void;
  onDeleted: (postId: number) => void;
}

function PostCard({
  canParticipate = true,
  post,
  linkToPost = true,
  onReactionsChange,
  onUpdated,
  onDeleted,
}: PostCardProps) {
  const viewer = useViewer();
  const isOwnPost = viewer.id === post.author.id;
  const displayName = profileDisplayName(post.author);
  const postPath =
    post.groupId === undefined
      ? `/posts/${post.id}`
      : `/groups/${post.groupId}/posts/${post.id}`;
  const publishedAt = new Date(post.createdAt);
  const commentLabel =
    post.commentCount === 1 ? "1 comment" : `${post.commentCount} comments`;

  return (
    <article
      className={`relative isolate rounded-2xl border border-line bg-raised p-4 transition has-[[aria-expanded=true]]:z-20 sm:p-5 ${
        linkToPost ? "hover:border-brand-500/40 hover:bg-raised/80" : ""
      }`}
    >
      {linkToPost && (
        <Link to={postPath} className="absolute inset-0">
          <span className="sr-only">View post by {displayName}</span>
        </Link>
      )}

      <header className="flex items-center gap-3">
        <Avatar
          size="sm"
          name={displayName}
          pictureUrl={post.author.profilePictureUrl}
        />
        <PostAuthorInfo author={post.author} displayName={displayName} />
        <p className="shrink-0 text-xs text-ink-soft">
          <time dateTime={post.createdAt}>
            {publishedAt.toLocaleDateString()}
          </time>
          {post.editedAt && (
            <span title={new Date(post.editedAt).toLocaleString()}>
              {" "}
              · Edited
            </span>
          )}
        </p>
        {isOwnPost && (
          <PostActions
            post={post}
            onUpdated={onUpdated}
            onDeleted={onDeleted}
          />
        )}
      </header>

      {post.content && (
        <p className="mt-3 text-[15px] leading-relaxed break-words whitespace-pre-line">
          {post.content}
        </p>
      )}

      <ImageGrid images={post.images} label={`Images by ${displayName} #`} />

      {post.teams.length > 0 && (
        <ul aria-label="Tagged teams" className="mt-3 flex flex-wrap gap-2">
          {post.teams.map((team) => (
            <li
              key={team.id}
              className="rounded-full bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-200 ring-1 ring-brand-500/25"
            >
              {team.shortName ?? team.name}
            </li>
          ))}
        </ul>
      )}

      <footer className="relative z-10 mt-4 flex items-center gap-1 border-t border-line pt-2 text-sm text-ink-soft">
        {linkToPost ? (
          <Link
            to={postPath}
            className="flex items-center gap-1.5 rounded-full px-2 py-1 hover:bg-midnight-soft"
          >
            <CommentIcon />
            <span aria-hidden="true">{post.commentCount}</span>
            <span className="sr-only">{commentLabel}</span>
          </Link>
        ) : (
          <span className="flex items-center gap-1.5 px-2 py-1">
            <CommentIcon />
            <span aria-hidden="true">{post.commentCount}</span>
            <span className="sr-only">{commentLabel}</span>
          </span>
        )}

        <ReactionBar
          disabled={!canParticipate}
          target="posts"
          id={post.id}
          reactions={post.reactions}
          onChange={(reactions) => onReactionsChange(post.id, reactions)}
        />
      </footer>
    </article>
  );
}

export default PostCard;
