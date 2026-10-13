import ProfileSection from "./ProfileSection";
import type { UserProfile } from "../../services/users";
import { profileBio } from "../../utils/profile";

function ProfileBio({ profile }: { profile: UserProfile }) {
  return (
    <ProfileSection title="Bio">
      <p className="mt-3 whitespace-pre-line">{profileBio(profile)}</p>
    </ProfileSection>
  );
}

export default ProfileBio;
