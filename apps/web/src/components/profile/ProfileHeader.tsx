import Avatar from "../Avatar";
import type { UserProfile } from "../../services/users";
import { profileDisplayName } from "../../utils/profile";

interface ProfileHeaderProps {
  profile: UserProfile;
  isOwnProfile: boolean;
}

function ProfileHeader({ profile, isOwnProfile }: ProfileHeaderProps) {
  const displayName = profileDisplayName(profile);

  return (
    <header className="mt-6 flex flex-wrap items-center gap-5">
      <Avatar name={displayName} pictureUrl={profile.profilePictureUrl} />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-bold">{displayName}</h1>
        <p className="mt-1 truncate text-slate-600">@{profile.username}</p>
      </div>
      {isOwnProfile && (
        <button
          type="button"
          disabled
          title="Editing your profile is coming soon"
          className="rounded border border-slate-300 bg-white px-3 py-2 text-sm font-medium disabled:text-slate-400"
        >
          Edit profile
        </button>
      )}
    </header>
  );
}

export default ProfileHeader;
