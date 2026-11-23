import { Link } from "react-router";
import TeamCrest from "../TeamCrest";
import BadgeIcon from "../icons/BadgeIcon";
import type { PostAuthor } from "../../services/posts";

interface PostAuthorInfoProps {
  author: PostAuthor;
  displayName: string;
}

function PostAuthorInfo({ author, displayName }: PostAuthorInfoProps) {
  const { favoriteTeam } = author;

  return (
    <div className="relative z-10 min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <Link
          to={`/profile/${author.id}`}
          className="min-w-0 truncate font-semibold hover:underline"
        >
          {displayName}
        </Link>
        {author.featuredBadge && (
          <span
            title={`${author.featuredBadge.name} badge`}
            className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-linear-to-br from-amber-200 to-amber-500 text-midnight ring-1 ring-amber-300/60"
          >
            {author.featuredBadge.image ? (
              <img
                src={author.featuredBadge.image}
                alt={`${author.featuredBadge.name} badge`}
                className="size-full object-cover object-top"
              />
            ) : (
              <BadgeIcon
                name={author.featuredBadge.icon}
                className="h-3.5 w-3.5"
              />
            )}
          </span>
        )}
        {favoriteTeam && (
          <span title={`Supports ${favoriteTeam.name}`}>
            <TeamCrest size="sm" team={favoriteTeam} />
          </span>
        )}
      </div>
      <p className="truncate text-sm text-ink-soft">@{author.username}</p>
    </div>
  );
}

export default PostAuthorInfo;
