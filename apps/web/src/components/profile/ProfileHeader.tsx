import Avatar from "../Avatar";
import Button from "../Button";
import type { UserProfile } from "../../services/users";
import { profileDisplayName } from "../../utils/profile";

interface ProfileHeaderProps {
  profile: UserProfile;
  isOwnProfile: boolean;
}

function ProfileHeader({ profile, isOwnProfile }: ProfileHeaderProps) {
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

      <div className="flex flex-col gap-4 px-5 pt-4 pb-6 sm:flex-row sm:items-end sm:gap-6 sm:px-8 sm:pb-8">
        <Avatar
          size="xl"
          name={displayName}
          pictureUrl={profile.profilePictureUrl}
          className="relative -mt-14 ring-4 ring-raised sm:-mt-16"
        />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold sm:text-3xl">
            {displayName}
          </h1>
          <p className="mt-1 truncate text-ink-soft">@{profile.username}</p>
        </div>
        {isOwnProfile && (
          <Button
            to="/profile/edit"
            size="lg"
            className="self-start sm:self-end"
          >
            Edit profile
          </Button>
        )}
      </div>
    </header>
  );
}

export default ProfileHeader;
