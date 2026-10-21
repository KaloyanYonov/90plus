import ProfileSection from "./ProfileSection";
import type { UserProfile } from "../../services/users";
import { profileBio } from "../../utils/profile";

function ProfileBio({ profile }: { profile: UserProfile }) {
  return (
    <ProfileSection title="Bio">
      <p className="mt-4 leading-relaxed break-words whitespace-pre-line text-ink">
        {profileBio(profile)}
      </p>
    </ProfileSection>
  );
}

export default ProfileBio;
