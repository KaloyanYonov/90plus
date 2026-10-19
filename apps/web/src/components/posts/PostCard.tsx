import { Link } from "react-router";
import Avatar from "../Avatar";
import PostAuthorInfo from "./PostAuthorInfo";
import ReactionBar from "../reactions/ReactionBar";
import type { Post } from "../../services/posts";
import type { Reactions } from "../../services/reactions";
import { profileDisplayName } from "../../utils/profile";

interface PostCardProps {
  post: Post;
  linkToPost?: boolean;
  onReactionsChange: (postId: number, reactions: Reactions) => void;
}

function PostCard({
  post,
  linkToPost = true,
  onReactionsChange,
}: PostCardProps) {
  const displayName = profileDisplayName(post.author);
  const publishedAt = new Date(post.createdAt);
  const commentLabel =
    post.commentCount === 1 ? "1 comment" : `${post.commentCount} comments`;

  return (
    <article className="relative isolate rounded border border-line bg-raised p-4">
      {linkToPost && (
        <Link to={`/posts/${post.id}`} className="absolute inset-0">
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
        <time
          dateTime={post.createdAt}
          className="shrink-0 text-xs text-ink-soft"
        >
          {publishedAt.toLocaleDateString()}
        </time>
      </header>

      <p className="mt-3 break-words whitespace-pre-line">{post.content}</p>

      {post.teams.length > 0 && (
        <ul aria-label="Tagged teams" className="mt-3 flex flex-wrap gap-2">
          {post.teams.map((team) => (
            <li
              key={team.id}
              className="rounded-full bg-midnight-soft px-3 py-1 text-xs font-semibold text-pitch-300"
            >
              {team.shortName ?? team.name}
            </li>
          ))}
        </ul>
      )}

      <footer className="relative z-10 mt-3 -ml-2 flex items-center gap-1 text-sm text-ink-soft">
        {linkToPost ? (
          <Link
            to={`/posts/${post.id}`}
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
          target="posts"
          id={post.id}
          reactions={post.reactions}
          onChange={(reactions) => onReactionsChange(post.id, reactions)}
        />
      </footer>
    </article>
  );
}

function CommentIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 10.5h8M8 14h5M21 12a8.5 8.5 0 0 1-12.6 7.45L3 21l1.6-4.8A8.5 8.5 0 1 1 21 12Z"
      />
    </svg>
  );
}

export default PostCard;
