import { Link } from "react-router";
import Avatar from "../Avatar";
import TeamCrest from "../TeamCrest";
import { profileDisplayName } from "../../utils/profile";
import type { UserSearchResult } from "../../services/users";

interface UserResultCardProps {
  user: UserSearchResult;
  note?: string;
  onClick?: () => void;
}

function UserResultCard({ user, note, onClick }: UserResultCardProps) {
  const displayName = profileDisplayName(user);

  return (
    <Link
      to={`/profile/${user.id}`}
      onClick={onClick}
      className="flex items-center gap-4 rounded-2xl border border-line bg-raised px-4 py-3 transition hover:border-brand-500/50 hover:bg-midnight-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
    >
      <Avatar
        size="sm"
        name={displayName}
        pictureUrl={user.profilePictureUrl}
      />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="truncate font-semibold">{displayName}</span>
          {note && (
            <span className="shrink-0 text-xs font-medium text-ink-faint">
              {note}
            </span>
          )}
        </p>
        <p className="truncate text-sm text-ink-soft">@{user.username}</p>
      </div>
      {user.favoriteTeam && (
        <span title={`Supports ${user.favoriteTeam.name}`}>
          <TeamCrest size="sm" team={user.favoriteTeam} />
        </span>
      )}
    </Link>
  );
}

export default UserResultCard;
