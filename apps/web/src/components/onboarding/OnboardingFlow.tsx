import { useEffect, useState, type SubmitEvent } from "react";
import OnboardingDialog from "./OnboardingDialog";
import ProfileDetailsStep, { type ProfileDetails } from "./ProfileDetailsStep";
import FavoriteTeamStep from "./FavoriteTeamStep";
import { saveOnboarding } from "../../services/profile";
import { fetchTeamsCatalog, type League, type Team } from "../../services/teams";

type Stage = "details" | "team" | "confirmation";

function OnboardingFlow({ onComplete }: { onComplete: () => void }) {
  const [catalog, setCatalog] = useState<{ teams: Team[]; leagues: League[] }>({
    teams: [],
    leagues: [],
  });
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [stage, setStage] = useState<Stage>("details");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [details, setDetails] = useState<ProfileDetails>({
    firstName: "",
    lastName: "",
    profilePictureUrl: "",
  });
  const [favoriteTeamId, setFavoriteTeamId] = useState("");

  useEffect(() => {
    fetchTeamsCatalog()
      .then(setCatalog)
      .catch(() => setError("Could not load teams. Please reload to try again."))
      .finally(() => setIsLoadingCatalog(false));
  }, []);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (stage === "details") {
      if (!details.firstName.trim() || !details.lastName.trim()) {
        setError("First and last name are required.");
        return;
      }
      setError("");
      setStage("team");
      return;
    }
    if (isSaving) return;
    setIsSaving(true);
    setError("");
    try {
      await saveOnboarding({
        ...details,
        favoriteTeamId: Number(favoriteTeamId),
      });
      setStage("confirmation");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save setup. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (stage === "confirmation") {
    return (
      <OnboardingDialog>
        <div className="grid gap-4">
          <h1>Confirm setup</h1>
          <p>Your profile is ready. Confirm to continue to your dashboard.</p>
          <button type="button" onClick={onComplete}>
            Confirm setup
          </button>
        </div>
      </OnboardingDialog>
    );
  }

  return (
    <OnboardingDialog>
      <form onSubmit={handleSubmit} className="grid gap-6">
        <h1>Set up your profile</h1>
        <ol className="grid gap-2">
          <li aria-current={stage === "details" ? "step" : undefined}>
            1. Your details
          </li>
          <li aria-current={stage === "team" ? "step" : undefined}>
            2. Favourite team
          </li>
        </ol>

        {stage === "details" ? (
          <ProfileDetailsStep
            values={details}
            onChange={(patch) =>
              setDetails((current) => ({ ...current, ...patch }))
            }
          />
        ) : isLoadingCatalog ? (
          <p role="status">Loading teams...</p>
        ) : (
          <FavoriteTeamStep
            teams={catalog.teams}
            leagues={catalog.leagues}
            selectedTeamId={favoriteTeamId}
            isSaving={isSaving}
            onSelect={setFavoriteTeamId}
            onBack={() => setStage("details")}
          />
        )}

        {error && <p role="alert">{error}</p>}
      </form>
    </OnboardingDialog>
  );
}

export default OnboardingFlow;
