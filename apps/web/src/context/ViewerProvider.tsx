import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ViewerContext } from "./ViewerContext";
import OnboardingModal from "../components/profile/OnboardingModal";
import Button from "../components/Button";
import {
  fetchCurrentUser,
  fetchUserProfile,
  type UserProfile,
} from "../services/users";

function ViewerProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<number | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadViewer() {
      let onboardingPending = false;
      try {
        const user = await fetchCurrentUser();
        if (!active) return;
        setId(user.id);
        onboardingPending = user.onboardingCompleted === false;
        setNeedsOnboarding(onboardingPending);
        const loaded = await fetchUserProfile(user.id).catch(
          (error: unknown) => {
            if (onboardingPending) throw error;
            return null;
          },
        );
        if (onboardingPending && !loaded) {
          throw new Error("Could not load your profile");
        }
        if (active && loaded) setProfile(loaded);
      } catch {
        if (active) {
          if (onboardingPending) {
            setLoadError("Could not load your profile. Please try again.");
          } else {
            setId(null);
          }
        }
      }
    }

    void loadViewer();
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const refresh = useCallback(() => {
    if (id === null) return Promise.resolve();
    return fetchUserProfile(id)
      .then((loaded) => {
        if (loaded) setProfile(loaded);
      })
      .catch(() => {});
  }, [id]);

  const value = useMemo(
    () => ({ id, profile, refresh }),
    [id, profile, refresh],
  );

  return (
    <ViewerContext.Provider value={value}>
      {children}
      {loadError && (
        <div
          role="alert"
          className="fixed right-4 bottom-4 z-50 rounded-xl border border-line bg-raised p-4 text-ink"
        >
          <p>{loadError}</p>
          <Button
            className="mt-3"
            onClick={() => {
              setLoadError("");
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            Retry
          </Button>
        </div>
      )}
      {needsOnboarding && profile && (
        <OnboardingModal
          profile={profile}
          onComplete={() => {
            setNeedsOnboarding(false);
            void refresh();
          }}
        />
      )}
    </ViewerContext.Provider>
  );
}

export default ViewerProvider;
