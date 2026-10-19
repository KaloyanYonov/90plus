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
    <>
      {profile.coverPictureUrl && (
        <img
          src={profile.coverPictureUrl}
          alt={`${displayName} cover picture`}
          className="mb-5 h-40 w-full rounded-lg border border-line object-cover"
        />
      )}
      <header className="flex flex-wrap items-center gap-5">
        <Avatar name={displayName} pictureUrl={profile.profilePictureUrl} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{displayName}</h1>
          <p className="mt-1 truncate text-ink-soft">@{profile.username}</p>
        </div>
        {isOwnProfile && (
          <Button to="/profile/edit" size="lg">
            Edit profile
          </Button>
        )}
      </header>
    </>
  );
}

export default ProfileHeader;
