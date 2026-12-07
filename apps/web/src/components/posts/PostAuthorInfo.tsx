import { Link } from "react-router";
import TeamCrest from "../TeamCrest";
import BadgeEmblem from "../BadgeEmblem";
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
        {author.featuredBadge && <BadgeEmblem badge={author.featuredBadge} />}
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
