import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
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
    return <p className="p-6">Loading profile...</p>;
  }

  if (current && "error" in current) {
    return (
      <main className="p-6">
        <p role="alert" className="text-red-700">
          {current.error}
        </p>
        <Link to="/dashboard" className="mt-4 inline-block underline">
          Dashboard
        </Link>
      </main>
    );
  }

  const profile = current?.profile ?? null;
  const viewerId = current?.viewerId ?? null;

  if (!profile) {
    return (
      <main className="p-6">
        <p>This profile does not exist.</p>
        <Link to="/dashboard" className="mt-4 inline-block underline">
          Dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="mx-auto max-w-2xl px-5 py-8">
        <Link to="/dashboard" className="text-sm underline">
          Dashboard
        </Link>
        <ProfileHeader
          profile={profile}
          isOwnProfile={viewerId === profile.id}
        />
        <ProfileBio profile={profile} />
        <FavoriteTeam profile={profile} />
      </div>
    </main>
  );
}

export default ProfilePage;
