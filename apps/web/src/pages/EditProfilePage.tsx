import { useEffect, useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router";
import TeamPicker from "../components/TeamPicker";
import TextField from "../components/TextField";
import { fetchTeamsCatalog, type League, type Team } from "../services/teams";
import {
  fetchCurrentUser,
  fetchUserProfile,
  updateMyProfile,
  type UserProfile,
} from "../services/users";

interface ProfileForm {
  firstName: string;
  lastName: string;
  bio: string;
  profilePictureUrl: string;
  favoriteTeamId: string;
}

interface EditProfileData {
  profile: UserProfile;
  leagues: League[];
  teams: Team[];
}

function EditProfilePage() {
  const navigate = useNavigate();
  const [data, setData] = useState<EditProfileData | null>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isTeamPickerOpen, setIsTeamPickerOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      fetchCurrentUser().then((viewer) => fetchUserProfile(viewer.id)),
      fetchTeamsCatalog(),
    ])
      .then(([profile, catalog]) => {
        if (!profile) throw new Error("Could not load your profile");
        setData({
          profile,
          leagues: catalog.leagues,
          teams: catalog.teams,
        });
        setForm({
          firstName: profile.firstName ?? "",
          lastName: profile.lastName ?? "",
          bio: profile.bio ?? "",
          profilePictureUrl: profile.profilePictureUrl ?? "",
          favoriteTeamId: profile.favoriteTeam
            ? String(profile.favoriteTeam.id)
            : "",
        });
      })
      .catch(() => {
        setLoadError("Could not load your profile. Please try again.");
      });
  }, []);

  function updateForm(field: keyof ProfileForm, value: string) {
    setForm((current) => (current ? { ...current, [field]: value } : current));
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !data || isSaving) return;

    setSaveError("");
    setIsSaving(true);
    try {
      await updateMyProfile({
        firstName: form.firstName.trim() || null,
        lastName: form.lastName.trim() || null,
        bio: form.bio.trim() || null,
        profilePictureUrl: form.profilePictureUrl.trim() || null,
        favoriteTeamId: form.favoriteTeamId
          ? Number(form.favoriteTeamId)
          : null,
      });
      navigate(`/profile/${data.profile.id}`, { replace: true });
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

  if (!data || !form) {
    return (
      <p role="status" className="p-6">
        Loading your profile...
      </p>
    );
  }

  const selectedTeam = data.teams.find(
    (team) => team.id === Number(form.favoriteTeamId),
  );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <section className="mx-auto max-w-2xl px-5 py-8">
        <Link to={`/profile/${data.profile.id}`} className="text-sm underline">
          Cancel
        </Link>
        <h1 className="mt-5 text-2xl font-bold">Edit profile</h1>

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

          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">Favorite team</span>
            <button
              type="button"
              onClick={() => setIsTeamPickerOpen(true)}
              className="flex min-h-11 items-center justify-between gap-3 rounded border border-slate-300 bg-white px-3 py-2 text-left hover:border-emerald-700"
            >
              <span>{selectedTeam?.name ?? "Choose a team"}</span>
              <span aria-hidden="true" className="text-slate-500">
                Change
              </span>
            </button>
          </div>

          {saveError && (
            <p role="alert" className="text-sm text-red-700">
              {saveError}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </button>
            <Link
              to={`/profile/${data.profile.id}`}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
            >
              Cancel
            </Link>
          </div>
        </form>
      </section>
      {isTeamPickerOpen && (
        <TeamPicker
          leagues={data.leagues}
          teams={data.teams}
          selectedTeamId={
            form.favoriteTeamId ? Number(form.favoriteTeamId) : null
          }
          onSelect={(teamId) =>
            updateForm("favoriteTeamId", teamId === null ? "" : String(teamId))
          }
          onClose={() => setIsTeamPickerOpen(false)}
        />
      )}
    </main>
  );
}

export default EditProfilePage;
