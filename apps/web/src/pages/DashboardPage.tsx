import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import OnboardingFlow from "../components/onboarding/OnboardingFlow";
import { fetchProfile, logout, type Profile } from "../services/profile";

function DashboardPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchProfile()
      .then(setProfile)
      .catch(() =>
        setError("Could not load your profile. Please reload to try again."),
      )
      .finally(() => setIsLoadingProfile(false));
  }, []);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setError("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setError("Could not log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  if (isLoadingProfile) {
    return <p className="p-6">Loading your profile...</p>;
  }

  if (!profile) {
    return (
      <p role="alert" className="p-6 text-red-700">
        {error}
      </p>
    );
  }

  if (!profile.onboarded) {
    return (
      <OnboardingFlow
        onComplete={() => setProfile({ ...profile, onboarded: true })}
      />
    );
  }

  return (
    <main className="p-6">
      <p>Welcome to your dashboard.</p>
      <Link to="/teams" className="mt-4 inline-block underline">
        Browse teams
      </Link>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <button type="button" disabled={isLoggingOut} onClick={handleLogout}>
        {isLoggingOut ? "Logging out..." : "Log out"}
      </button>
    </main>
  );
}

export default DashboardPage;
