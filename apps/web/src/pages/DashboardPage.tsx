import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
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
    <main className="p-6">
      <p>Welcome to your dashboard.</p>
      <Link to="/teams" className="mt-4 inline-block underline">
        Browse teams
      </Link>
      {profileId !== null && (
        <Link
          to={`/profile/${profileId}`}
          className="mt-4 ml-4 inline-block underline"
        >
          My profile
        </Link>
      )}
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <button type="button" disabled={isLoading} onClick={handleLogout}>
        {isLoading ? "Logging out..." : "Log out"}
      </button>
    </main>
  );
}

export default DashboardPage;
