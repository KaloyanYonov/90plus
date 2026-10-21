import { useEffect, useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router";
import Button from "../components/Button";
import FavoriteTeamField from "../components/profile/FavoriteTeamField";
import ImageField, {
  type ImageSelection,
} from "../components/profile/ImageField";
import TextField from "../components/TextField";
import { useViewer } from "../hooks/useViewer";
import {
  fetchCurrentUser,
  fetchUserProfile,
  updateMyProfile,
  uploadProfileImage,
  type ProfileImage,
  type ProfileTeam,
  type UserProfile,
} from "../services/users";
import { profileDisplayName } from "../utils/profile";

interface ProfileForm {
  firstName: string;
  lastName: string;
  bio: string;
  avatar: ImageSelection;
  cover: ImageSelection;
  favoriteTeam: ProfileTeam | null;
}

function EditProfilePage() {
  const navigate = useNavigate();
  const { refresh: refreshViewer } = useViewer();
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
          avatar: { url: profile.profilePictureUrl, file: null },
          cover: { url: profile.coverPictureUrl, file: null },
          favoriteTeam: profile.favoriteTeam,
        });
      })
      .catch(() => {
        setLoadError("Could not load your profile. Please try again.");
      });
  }, []);

  function updateForm(field: "firstName" | "lastName" | "bio", value: string) {
    setForm((current) => (current ? { ...current, [field]: value } : current));
  }

  function selectImage(image: ProfileImage, selection: ImageSelection) {
    setForm((current) =>
      current ? { ...current, [image]: selection } : current,
    );
  }

  function selectTeam(team: ProfileTeam | null) {
    setForm((current) =>
      current ? { ...current, favoriteTeam: team } : current,
    );
  }

  function saveImage(image: ProfileImage, selection: ImageSelection) {
    return selection.file
      ? uploadProfileImage(image, selection.file)
      : Promise.resolve(selection.url);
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
        profilePictureUrl: await saveImage("avatar", form.avatar),
        coverPictureUrl: await saveImage("cover", form.cover),
        favoriteTeamId: form.favoriteTeam?.id ?? null,
      });
      void refreshViewer();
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
      <p role="alert" className="text-red-400">
        {loadError}
      </p>
    );
  }

  if (!profile || !form) {
    return <p role="status">Loading your profile...</p>;
  }

  const displayName = profileDisplayName({ ...profile, ...form });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Edit profile</h1>

      <form
        onSubmit={handleSubmit}
        className="mt-6 flex flex-col gap-6 rounded-2xl border border-line bg-raised p-5 sm:p-8"
      >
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

        <ImageField
          label="Profile picture"
          image="avatar"
          name={displayName}
          value={form.avatar}
          onChange={(selection) => selectImage("avatar", selection)}
        />

        <ImageField
          label="Cover picture"
          image="cover"
          name={displayName}
          value={form.cover}
          onChange={(selection) => selectImage("cover", selection)}
        />

        <FavoriteTeamField selected={form.favoriteTeam} onSelect={selectTeam} />

        {saveError && (
          <p role="alert" className="text-sm text-red-400">
            {saveError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-6">
          <Button
            type="submit"
            variant="primary"
            disabled={isSaving}
            aria-busy={isSaving}
            size="lg"
          >
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
          <Button size="lg" to={`/profile/${profile.id}`}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

export default EditProfilePage;
