import Avatar from "../Avatar";
import Button from "../Button";
import FeaturedBadge from "../FeaturedBadge";
import KalosAmount from "../KalosAmount";
import TeamCrest from "../TeamCrest";
import ShieldIcon from "../icons/ShieldIcon";
import FollowButton from "./FollowButton";
import type { FollowDirection, FollowSummary } from "../../services/follows";
import type { UserProfile } from "../../services/users";
import {
  favoriteTeamLabel,
  profileBio,
  profileDisplayName,
} from "../../utils/profile";

interface ProfileHeaderProps {
  profile: UserProfile;
  isOwnProfile: boolean;
  onFollowChange: (summary: FollowSummary) => void;
  onOpenFollowList: (direction: FollowDirection) => void;
}

function ProfileHeader({
  profile,
  isOwnProfile,
  onFollowChange,
  onOpenFollowList,
}: ProfileHeaderProps) {
  const displayName = profileDisplayName(profile);

  return (
    <header className="overflow-hidden rounded-3xl border border-line bg-raised">
      {profile.coverPictureUrl ? (
        <img
          src={profile.coverPictureUrl}
          alt={`${displayName} cover picture`}
          className="aspect-[3/1] w-full object-cover sm:aspect-[4/1]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="relative aspect-[3/1] overflow-hidden bg-linear-to-br from-brand-700 via-brand-900 to-flare-500/50 sm:aspect-[4/1]"
        >
          <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
          <div className="absolute top-1/2 left-1/2 size-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 sm:size-40" />
        </div>
      )}

      <div className="px-5 pt-4 pb-6 sm:px-8 sm:pb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
          <Avatar
            size="xl"
            name={displayName}
            pictureUrl={profile.profilePictureUrl}
            className="relative -mt-14 ring-4 ring-raised sm:-mt-16"
          />
          <div className="min-w-0 flex-1">
            <div className="grid grid-cols-[minmax(0,max-content)_auto] items-center gap-x-3">
              <h1 className="truncate text-2xl font-bold sm:text-3xl">
                {displayName}
              </h1>
              {!isOwnProfile && (
                <FollowButton
                  key={profile.id}
                  userId={profile.id}
                  isFollowing={profile.isFollowing}
                  onChange={onFollowChange}
                />
              )}
            </div>
            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2">
              <p className="truncate text-ink-soft">@{profile.username}</p>
              {profile.featuredBadge && (
                <FeaturedBadge badge={profile.featuredBadge} />
              )}
            </div>
            <div className="mt-3 flex gap-4 text-sm text-ink-soft">
              <button
                type="button"
                className="cursor-pointer hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-400"
                aria-haspopup="dialog"
                onClick={() => onOpenFollowList("followers")}
              >
                <span className="font-semibold text-ink">
                  {profile.followerCount}
                </span>{" "}
                {profile.followerCount === 1 ? "follower" : "followers"}
              </button>
              <button
                type="button"
                className="cursor-pointer hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-400"
                aria-haspopup="dialog"
                onClick={() => onOpenFollowList("following")}
              >
                <span className="font-semibold text-ink">
                  {profile.followingCount}
                </span>{" "}
                following
              </button>
              {profile.kalos !== null && (
                <KalosAmount
                  amount={profile.kalos}
                  className="font-semibold text-ink"
                />
              )}
            </div>
          </div>
          {isOwnProfile && (
            <Button to="/profile/edit" size="lg" className="self-start">
              Edit profile
            </Button>
          )}
        </div>
        <p className="mt-5 leading-relaxed break-words whitespace-pre-line text-ink">
          {profileBio(profile)}
        </p>
        <p className="mt-4 flex min-w-0 items-center gap-3 font-semibold text-ink">
          {profile.favoriteTeam ? (
            <TeamCrest size="lg" team={profile.favoriteTeam} />
          ) : (
            <span className="grid size-12 shrink-0 place-items-center rounded-full border border-dashed border-line text-ink-faint">
              <ShieldIcon className="size-6" />
            </span>
          )}
          <span className="sr-only">Favourite team:</span>
          <span className="truncate">{favoriteTeamLabel(profile)}</span>
        </p>
      </div>
    </header>
  );
}

export default ProfileHeader;
