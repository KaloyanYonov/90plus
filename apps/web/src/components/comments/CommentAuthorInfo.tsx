import { Link } from "react-router";
import TeamCrest from "../TeamCrest";
import type { PostAuthor } from "../../services/posts";

interface CommentAuthorInfoProps {
  author: PostAuthor;
  displayName: string;
  createdAt: string;
}

function CommentAuthorInfo({
  author,
  displayName,
  createdAt,
}: CommentAuthorInfoProps) {
  const { favoriteTeam } = author;

  return (
    <header className="flex flex-wrap items-center gap-x-1.5 text-sm">
      <Link
        to={`/profile/${author.id}`}
        className="max-w-full truncate font-semibold hover:underline"
      >
        {displayName}
      </Link>
      {favoriteTeam && (
        <span title={`Supports ${favoriteTeam.name}`}>
          <TeamCrest size="sm" team={favoriteTeam} />
        </span>
      )}
      <span className="truncate text-slate-500">@{author.username}</span>
      <span aria-hidden="true" className="text-slate-400">
        &middot;
      </span>
      <time dateTime={createdAt} className="text-slate-500">
        {new Date(createdAt).toLocaleDateString()}
      </time>
    </header>
  );
}

export default CommentAuthorInfo;
