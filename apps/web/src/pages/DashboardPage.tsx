import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import FeedSection from "../components/posts/FeedSection";
import { fetchCurrentUser } from "../services/users";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

function DashboardPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [profileId, setProfileId] = useState<number | null>(null);

  useEffect(() => {
    fetchCurrentUser()
      .then((user) => setProfileId(user.id))
      .catch(() => setProfileId(null));
  }, []);

  async function handleLogout() {
    if (isLoading) return;
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Logout failed");
      navigate("/login", { replace: true });
    } catch {
      setError("Could not log out. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="mx-auto max-w-2xl px-5 py-8">
        <header className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">90+</h1>
          <div className="ml-auto flex items-center gap-3">
            {profileId !== null && (
              <Link to={`/profile/${profileId}`} className="text-sm underline">
                My profile
              </Link>
            )}
            <button
              type="button"
              disabled={isLoading}
              onClick={handleLogout}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100 disabled:opacity-50"
            >
              {isLoading ? "Logging out..." : "Log out"}
            </button>
          </div>
        </header>

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <FeedSection />
      </div>
    </main>
  );
}

export default DashboardPage;
