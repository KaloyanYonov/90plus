import Avatar from "../Avatar";
import PostAuthorInfo from "./PostAuthorInfo";
import type { Post } from "../../services/posts";
import { profileDisplayName } from "../../utils/profile";

function PostCard({ post }: { post: Post }) {
  const displayName = profileDisplayName(post.author);
  const publishedAt = new Date(post.createdAt);

  return (
    <article className="rounded border border-slate-200 bg-white p-4">
      <header className="flex items-center gap-3">
        <Avatar
          size="sm"
          name={displayName}
          pictureUrl={post.author.profilePictureUrl}
        />
        <PostAuthorInfo author={post.author} displayName={displayName} />
        <time
          dateTime={post.createdAt}
          className="shrink-0 text-xs text-slate-500"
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
              className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900"
            >
              {team.shortName ?? team.name}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export default PostCard;
