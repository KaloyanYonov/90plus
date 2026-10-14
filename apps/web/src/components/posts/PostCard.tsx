import { Link } from "react-router";
import Avatar from "../Avatar";
import TeamCrest from "../TeamCrest";
import type { Post } from "../../services/posts";
import { profileDisplayName } from "../../utils/profile";

function PostCard({ post }: { post: Post }) {
  const displayName = profileDisplayName(post.author);
  const publishedAt = new Date(post.createdAt);
  const { favoriteTeam } = post.author;

  return (
    <article className="rounded border border-slate-200 bg-white p-4">
      <header className="flex items-center gap-3">
        <Avatar
          size="sm"
          name={displayName}
          pictureUrl={post.author.profilePictureUrl}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link
              to={`/profile/${post.author.id}`}
              className="min-w-0 truncate font-semibold hover:underline"
            >
              {displayName}
            </Link>
            {favoriteTeam && (
              <span title={`Supports ${favoriteTeam.name}`}>
                <TeamCrest size="sm" team={favoriteTeam} />
              </span>
            )}
          </div>
          <p className="truncate text-sm text-slate-600">
            @{post.author.username}
          </p>
        </div>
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
