import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import Button from "../Button";
import FeedIcon from "../icons/FeedIcon";
import LogOutIcon from "../icons/LogOutIcon";
import NewPostIcon from "../icons/NewPostIcon";
import ProfileIcon from "../icons/ProfileIcon";
import { useComposer } from "../../hooks/useComposer";
import { useViewer } from "../../hooks/useViewer";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

function AppNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { id: profileId } = useViewer();
  const { open: openComposer } = useComposer();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Logout failed");
      void navigate("/login", { replace: true });
    } catch {
      setError("Could not log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  const profilePath = profileId === null ? null : `/profile/${profileId}`;

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 z-20 flex flex-wrap items-center gap-1 border-b border-line bg-midnight px-4 py-2 xl:fixed xl:inset-y-0 xl:left-0 xl:w-60 xl:flex-col xl:items-stretch xl:gap-2 xl:border-r xl:border-b-0 xl:px-3 xl:py-6"
    >
      <Link
        to="/dashboard"
        className="px-2 text-xl font-bold text-ink xl:mb-4 xl:text-2xl"
      >
        90<span className="text-pitch-400">+</span>
      </Link>

      <Button
        variant="nav"
        to="/dashboard"
        aria-current={pathname === "/dashboard" ? "page" : undefined}
        className="xl:w-full xl:justify-start"
      >
        <FeedIcon className="h-5 w-5" />
        Feed
      </Button>

      {profilePath && (
        <Button
          variant="nav"
          to={profilePath}
          aria-current={pathname === profilePath ? "page" : undefined}
          className="xl:w-full xl:justify-start"
        >
          <ProfileIcon className="h-5 w-5" />
          My profile
        </Button>
      )}

      <Button
        variant="nav"
        onClick={openComposer}
        className="xl:w-full xl:justify-start"
      >
        <NewPostIcon className="h-5 w-5" />
        New post
      </Button>

      <Button
        variant="nav"
        disabled={isLoggingOut}
        onClick={handleLogout}
        className="ml-auto xl:mt-auto xl:ml-0 xl:w-full xl:justify-start"
      >
        <LogOutIcon className="h-5 w-5" />
        {isLoggingOut ? "Logging out..." : "Log out"}
      </Button>

      {error && (
        <p role="alert" className="w-full px-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </nav>
  );
}

export default AppNav;
