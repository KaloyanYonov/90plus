import { useRef, useState, type SubmitEvent } from "react";
import Button from "../Button";
import Modal from "../Modal";
import TextField from "../TextField";
import FavoriteTeamField from "./FavoriteTeamField";
import {
  updateMyProfile,
  type ProfileTeam,
  type UserProfile,
} from "../../services/users";

interface OnboardingModalProps {
  profile: UserProfile;
  onComplete: () => void;
}

function OnboardingModal({ profile, onComplete }: OnboardingModalProps) {
  const [firstName, setFirstName] = useState(profile.firstName ?? "");
  const [lastName, setLastName] = useState(profile.lastName ?? "");
  const [favoriteTeam, setFavoriteTeam] = useState<ProfileTeam | null>(
    profile.favoriteTeam,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef(false);
  const hasProfileInfo =
    firstName.trim().length > 0 ||
    lastName.trim().length > 0 ||
    favoriteTeam !== null;

  async function complete(skip: boolean) {
    if (saving.current) return;
    saving.current = true;
    setIsSaving(true);
    setError("");
    try {
      await updateMyProfile({
        onboardingCompleted: true,
        ...(!skip && {
          firstName: firstName.trim() || null,
          lastName: lastName.trim() || null,
          favoriteTeamId: favoriteTeam?.id ?? null,
        }),
      });
      onComplete();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not save your profile. Please try again.",
      );
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasProfileInfo) return;
    void complete(false);
  }

  return (
    <Modal
      title="Welcome to 90plus!"
      isOpen
      compact
      scrollable
      onClose={() => {}}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <p className="text-sm text-ink-soft">
          Make yourself at home. Add your name and favorite team so other fans
          can get to know you. Everything is optional and can be changed later
          in Edit profile.
        </p>
        <fieldset disabled={isSaving} className="flex min-w-0 flex-col gap-5">
          <TextField
            label="First name"
            name="firstName"
            autoComplete="given-name"
            maxLength={50}
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
          <TextField
            label="Last name"
            name="lastName"
            autoComplete="family-name"
            maxLength={50}
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
          <FavoriteTeamField
            selected={favoriteTeam}
            onSelect={setFavoriteTeam}
          />
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
          <Button disabled={isSaving} onClick={() => void complete(true)}>
            Skip for now
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSaving || !hasProfileInfo}
            aria-busy={isSaving}
          >
            {isSaving ? "Saving..." : "Save and continue"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default OnboardingModal;
