import { useEffect, useState } from "react";
import { useParams } from "react-router";
import ProfileActivity from "../components/profile/ProfileActivity";
import ProfileHeader from "../components/profile/ProfileHeader";
import FollowListModal from "../components/profile/FollowListModal";
import type { FollowDirection, FollowSummary } from "../services/follows";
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
  const [followList, setFollowList] = useState<{
    profile: UserProfile;
    direction: FollowDirection;
  } | null>(null);

  useEffect(() => {
    if (profileId === null) return;
    let active = true;
    Promise.all([fetchUserProfile(profileId), fetchCurrentUser()])
      .then(([profile, viewer]) => {
        if (active) setLoaded({ id: profileId, profile, viewerId: viewer.id });
      })
      .catch(() => {
        if (!active) return;
        setLoaded({
          id: profileId,
          error: "Could not load this profile. Please reload to try again.",
        });
      });
    return () => {
      active = false;
    };
  }, [profileId]);

  function handleFollowChange(summary: FollowSummary) {
    setLoaded((current) =>
      current?.id === profileId && "profile" in current && current.profile
        ? { ...current, profile: { ...current.profile, ...summary } }
        : current,
    );
  }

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
    <div className="mx-auto max-w-3xl">
      <ProfileHeader
        profile={profile}
        isOwnProfile={viewerId === profile.id}
        onFollowChange={handleFollowChange}
        onOpenFollowList={(direction) => setFollowList({ profile, direction })}
      />

      <ProfileActivity
        key={profile.id}
        userId={profile.id}
        username={profile.username}
        isOwnProfile={viewerId === profile.id}
        className="mt-6"
      />

      {followList?.profile === profile && (
        <FollowListModal
          key={`${profile.id}:${followList.direction}`}
          userId={profile.id}
          direction={followList.direction}
          onClose={() => setFollowList(null)}
        />
      )}
    </div>
  );
}

export default ProfilePage;
