import ProfileSection from "./ProfileSection";
import type { ProfileTeam, UserProfile } from "../../services/users";
import { favoriteTeamLabel } from "../../utils/profile";

function TeamCrest({ team }: { team: ProfileTeam }) {
  return (
    <div className="grid size-12 shrink-0 place-items-center rounded-full bg-midnight-soft text-xs font-bold text-pitch-300">
      {team.crestUrl ? (
        <img
          src={team.crestUrl}
          alt={`${team.name} crest`}
          loading="lazy"
          className="size-9 object-contain"
        />
      ) : (
        (team.tla ?? team.shortName?.slice(0, 3).toUpperCase() ?? "FC")
      )}
    </div>
  );
}

function FavoriteTeam({ profile }: { profile: UserProfile }) {
  return (
    <ProfileSection title="Favourite team">
      <div className="mt-3 flex items-center gap-4">
        {profile.favoriteTeam && <TeamCrest team={profile.favoriteTeam} />}
        <p className="truncate font-semibold">{favoriteTeamLabel(profile)}</p>
      </div>
    </ProfileSection>
  );
}

export default FavoriteTeam;
