import { useEffect, useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router";
import FavoriteTeamField from "../components/profile/FavoriteTeamField";
import TextField from "../components/TextField";
import {
  fetchCurrentUser,
  fetchUserProfile,
  updateMyProfile,
  type ProfileTeam,
  type UserProfile,
} from "../services/users";

interface ProfileForm {
  firstName: string;
  lastName: string;
  bio: string;
  profilePictureUrl: string;
  favoriteTeam: ProfileTeam | null;
}

function EditProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchCurrentUser()
      .then((viewer) => fetchUserProfile(viewer.id))
      .then((profile) => {
        if (!profile) throw new Error("Could not load your profile");
        setProfile(profile);
        setForm({
          firstName: profile.firstName ?? "",
          lastName: profile.lastName ?? "",
          bio: profile.bio ?? "",
          profilePictureUrl: profile.profilePictureUrl ?? "",
          favoriteTeam: profile.favoriteTeam,
        });
      })
      .catch(() => {
        setLoadError("Could not load your profile. Please try again.");
      });
  }, []);

  function updateForm(
    field: keyof Omit<ProfileForm, "favoriteTeam">,
    value: string,
  ) {
    setForm((current) => (current ? { ...current, [field]: value } : current));
  }

  function selectTeam(team: ProfileTeam | null) {
    setForm((current) =>
      current ? { ...current, favoriteTeam: team } : current,
    );
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !profile || isSaving) return;

    setSaveError("");
    setIsSaving(true);
    try {
      await updateMyProfile({
        firstName: form.firstName.trim() || null,
        lastName: form.lastName.trim() || null,
        bio: form.bio.trim() || null,
        profilePictureUrl: form.profilePictureUrl.trim() || null,
        favoriteTeamId: form.favoriteTeam?.id ?? null,
      });
      navigate(`/profile/${profile.id}`, { replace: true });
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Could not save your profile. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p role="alert" className="text-red-700">
          {loadError}
        </p>
        <Link to="/dashboard" className="mt-4 inline-block underline">
          Dashboard
        </Link>
      </main>
    );
  }

  if (!profile || !form) {
    return (
      <p role="status" className="p-6">
        Loading your profile...
      </p>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <section className="mx-auto max-w-2xl px-5 py-8">
        <h1 className="text-2xl font-bold">Edit profile</h1>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
          <TextField
            label="First name"
            name="firstName"
            value={form.firstName}
            onChange={(event) => updateForm("firstName", event.target.value)}
            maxLength={50}
          />

          <TextField
            label="Last name"
            name="lastName"
            value={form.lastName}
            onChange={(event) => updateForm("lastName", event.target.value)}
            maxLength={50}
          />

          <TextField
            multiline
            showCount
            label="Bio"
            name="bio"
            value={form.bio}
            onChange={(event) => updateForm("bio", event.target.value)}
            maxLength={500}
            rows={5}
          />

          <TextField
            type="url"
            label="Profile picture URL"
            name="profilePictureUrl"
            value={form.profilePictureUrl}
            onChange={(event) =>
              updateForm("profilePictureUrl", event.target.value)
            }
          />

          <FavoriteTeamField
            selected={form.favoriteTeam}
            onSelect={selectTeam}
          />

          {saveError && (
            <p role="alert" className="text-sm text-red-700">
              {saveError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </button>
            <Link
              to={`/profile/${profile.id}`}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
            >
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}

export default EditProfilePage;
