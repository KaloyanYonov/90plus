import { useEffect, useState } from "react";
import { useParams } from "react-router";
import FavoriteTeam from "../components/profile/FavoriteTeam";
import ProfileBio from "../components/profile/ProfileBio";
import ProfileHeader from "../components/profile/ProfileHeader";
import {
  fetchCurrentUser,
  fetchUserProfile,
  type UserProfile,
} from "../services/users";

type LoadedProfile =
  | { id: number; profile: UserProfile | null; viewerId: number }
  | { id: number; error: string };

function ProfilePage() {
  const { id } = useParams();
  const profileId = /^[1-9]\d*$/.test(id ?? "") ? Number(id) : null;
  const [loaded, setLoaded] = useState<LoadedProfile | null>(null);

  useEffect(() => {
    if (profileId === null) return;
    Promise.all([fetchUserProfile(profileId), fetchCurrentUser()])
      .then(([profile, viewer]) =>
        setLoaded({ id: profileId, profile, viewerId: viewer.id }),
      )
      .catch(() =>
        setLoaded({
          id: profileId,
          error: "Could not load this profile. Please reload to try again.",
        }),
      );
  }, [profileId]);

  const current = loaded?.id === profileId ? loaded : null;

  if (profileId !== null && !current) {
    return <p>Loading profile...</p>;
  }

  if (current && "error" in current) {
    return (
      <p role="alert" className="text-red-400">
        {current.error}
      </p>
    );
  }

  const profile = current?.profile ?? null;
  const viewerId = current?.viewerId ?? null;

  if (!profile) {
    return <p>This profile does not exist.</p>;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <ProfileHeader profile={profile} isOwnProfile={viewerId === profile.id} />
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_20rem]">
        <ProfileBio profile={profile} />
        <FavoriteTeam profile={profile} />
      </div>
    </div>
  );
}

export default ProfilePage;
