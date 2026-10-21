import Avatar from "../Avatar";
import Button from "../Button";
import TeamCrest from "../TeamCrest";
import { useViewer } from "../../hooks/useViewer";
import { favoriteTeamLabel, profileDisplayName } from "../../utils/profile";

function ProfileSummaryCard() {
  const { profile } = useViewer();

  if (!profile) {
    return (
      <div
        aria-hidden="true"
        className="h-64 animate-pulse rounded-2xl border border-line bg-raised motion-reduce:animate-none"
      />
    );
  }

  const displayName = profileDisplayName(profile);

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-raised">
      {profile.coverPictureUrl ? (
        <img
          src={profile.coverPictureUrl}
          alt=""
          className="h-24 w-full object-cover"
        />
      ) : (
        <div className="h-24 bg-linear-to-br from-brand-700 via-brand-900 to-flare-500/60" />
      )}

      <div className="px-5 pb-5">
        <Avatar
          size="md"
          name={displayName}
          pictureUrl={profile.profilePictureUrl}
          className="relative -mt-8 ring-4 ring-raised"
        />
        <h2 className="mt-3 truncate text-lg font-bold">{displayName}</h2>
        <p className="truncate text-sm text-ink-soft">@{profile.username}</p>

        <div className="mt-4 flex items-center gap-3 rounded-xl bg-midnight px-3 py-2.5">
          {profile.favoriteTeam && (
            <TeamCrest size="sm" team={profile.favoriteTeam} />
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wider text-ink-faint uppercase">
              Supports
            </p>
            <p className="truncate text-sm font-semibold">
              {favoriteTeamLabel(profile)}
            </p>
          </div>
        </div>

        <Button
          to={`/profile/${profile.id}`}
          glove={false}
          className="mt-4 w-full"
        >
          View profile
        </Button>
      </div>
    </section>
  );
}

export default ProfileSummaryCard;
