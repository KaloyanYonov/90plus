import ProfileSection from "./ProfileSection";
import TeamCrest from "../TeamCrest";
import ShieldIcon from "../icons/ShieldIcon";
import type { UserProfile } from "../../services/users";
import { favoriteTeamLabel } from "../../utils/profile";

function FavoriteTeam({ profile }: { profile: UserProfile }) {
  return (
    <ProfileSection title="Favourite team">
      <div className="mt-4 flex items-center gap-4">
        {profile.favoriteTeam ? (
          <TeamCrest size="xl" team={profile.favoriteTeam} />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-16 shrink-0 place-items-center rounded-2xl border border-dashed border-line text-ink-faint"
          >
            <ShieldIcon className="size-7" />
          </span>
        )}
        <p className="min-w-0 truncate font-display text-xl font-semibold">
          {favoriteTeamLabel(profile)}
        </p>
      </div>
    </ProfileSection>
  );
}

export default FavoriteTeam;
