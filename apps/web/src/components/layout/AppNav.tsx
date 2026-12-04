import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import Button from "../Button";
import FeedIcon from "../icons/FeedIcon";
import LogOutIcon from "../icons/LogOutIcon";
import NewPostIcon from "../icons/NewPostIcon";
import ProfileIcon from "../icons/ProfileIcon";
import PlusIcon from "../icons/PlusIcon";
import SearchIcon from "../icons/SearchIcon";
import GroupsIcon from "../icons/GroupsIcon";
import ShieldIcon from "../icons/ShieldIcon";
import TrophyIcon from "../icons/TrophyIcon";
import BadgeIcon from "../icons/BadgeIcon";
import BellIcon from "../icons/BellIcon";
import { useComposer } from "../../hooks/useComposer";
import { useViewer } from "../../hooks/useViewer";
import { useUnreadNotifications } from "../../hooks/useUnreadNotifications";
import { unreadBadgeLabel } from "../../utils/notifications";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const MENU_ID = "app-nav-menu";

function AppNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { id: profileId } = useViewer();
  const { open: openComposer } = useComposer();
  const { unreadCount } = useUnreadNotifications();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  function handleCompose() {
    setIsMenuOpen(false);
    openComposer();
  }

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
      void navigate("/", { replace: true });
    } catch {
      setError("Could not log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  const profilePath = profileId === null ? null : `/profile/${profileId}`;
  const itemClass =
    "py-2.5 lg:w-full lg:px-0 lg:py-3 2xl:justify-start 2xl:px-4";
  const labelClass = "sm:sr-only 2xl:not-sr-only";

  return (
    <>
      {isMenuOpen && (
        <div
          aria-hidden="true"
          data-testid="nav-backdrop"
          onClick={closeMenu}
          className="fixed inset-0 z-20 bg-black/50 backdrop-blur-sm sm:hidden"
        />
      )}
      <nav
        aria-label="Main"
        onKeyDown={(event) => event.key === "Escape" && closeMenu()}
        className="sticky top-0 z-20 flex h-16 items-center gap-1 border-b border-line bg-midnight/80 px-4 backdrop-blur-xl sm:gap-2 sm:px-6 lg:h-screen lg:w-20 lg:shrink-0 lg:flex-col lg:items-stretch lg:gap-1.5 lg:border-r lg:border-b-0 lg:bg-transparent lg:px-3 lg:py-6 lg:backdrop-blur-none 2xl:w-64 2xl:px-4"
      >
        <Link
          to="/dashboard"
          onClick={closeMenu}
          className="px-1 font-display text-2xl font-bold tracking-tight text-ink sm:mr-4 lg:mr-0 lg:mb-6 lg:text-center lg:text-3xl 2xl:px-4 2xl:text-left"
        >
          90<span className="text-brand-gradient">+</span>
        </Link>

        <div className="ml-auto flex items-center sm:contents">
          <Button
            variant="nav"
            to="/notifications"
            onClick={closeMenu}
            aria-label={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : "Notifications"
            }
            aria-current={pathname === "/notifications" ? "page" : undefined}
            className={`max-sm:h-11 max-sm:w-11 max-sm:px-0 sm:order-1 ${itemClass}`}
          >
            <span className="relative shrink-0">
              <BellIcon className="h-5 w-5 lg:h-6 lg:w-6" />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-flare-500 px-1 text-[10px] leading-none font-bold text-white"
                >
                  {unreadBadgeLabel(unreadCount)}
                </span>
              )}
            </span>
            <span className={`${labelClass} max-sm:sr-only`}>
              Notifications
            </span>
          </Button>

          {profilePath && (
            <Button
              variant="nav"
              to={profilePath}
              onClick={closeMenu}
              aria-current={pathname === profilePath ? "page" : undefined}
              className={`max-sm:h-11 max-sm:w-11 max-sm:px-0 sm:order-1 ${itemClass}`}
            >
              <ProfileIcon className="h-5 w-5 shrink-0 lg:h-6 lg:w-6" />
              <span className={`${labelClass} max-sm:sr-only`}>My profile</span>
            </Button>
          )}

          <Button
            variant="nav"
            aria-label={
              isMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={isMenuOpen}
            aria-controls={MENU_ID}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="h-13 w-13 sm:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-6 w-6"
              shrink-0
            >
              <path
                strokeLinecap="round"
                d={
                  isMenuOpen
                    ? "m6 6 12 12M6 18 18 6"
                    : "M4 6h16M4 12h16M4 18h16"
                }
              />
            </svg>
          </Button>
        </div>

        <div
          id={MENU_ID}
          className={`${isMenuOpen ? "flex" : "hidden"} absolute top-full right-0 left-0 pt-6 flex-col gap-1 border border-line bg-raised p-2 shadow-2xl shadow-black/50 sm:contents`}
        >
          <Button
            variant="nav"
            to="/dashboard"
            onClick={closeMenu}
            aria-current={pathname === "/dashboard" ? "page" : undefined}
            className={`justify-start sm:justify-center ${itemClass}`}
          >
            <FeedIcon className="h-5 w-5 shrink-0 lg:h-6 lg:w-6" />
            <span className={labelClass}>Feed</span>
          </Button>

          <Button
            variant="nav"
            to="/my-team"
            onClick={closeMenu}
            aria-current={pathname === "/my-team" ? "page" : undefined}
            className={`justify-start sm:justify-center ${itemClass}`}
          >
            <ShieldIcon className="h-5 w-5 shrink-0 lg:h-6 lg:w-6" />
            <span className={labelClass}>My team</span>
          </Button>

          <Button
            variant="nav"
            to="/predictions"
            onClick={closeMenu}
            aria-current={pathname === "/predictions" ? "page" : undefined}
            className={`justify-start sm:justify-center ${itemClass}`}
          >
            <TrophyIcon className="h-5 w-5 shrink-0 lg:h-6 lg:w-6" />
            <span className={labelClass}>Predictions</span>
          </Button>

          <Button
            variant="nav"
            to="/badges"
            onClick={closeMenu}
            aria-current={pathname === "/badges" ? "page" : undefined}
            className={`justify-start sm:justify-center ${itemClass}`}
          >
            <BadgeIcon
              name="medal"
              className="h-5 w-5 shrink-0 lg:h-6 lg:w-6"
            />
            <span className={labelClass}>Badges</span>
          </Button>

          <Button
            variant="nav"
            to="/search"
            onClick={closeMenu}
            aria-current={pathname === "/search" ? "page" : undefined}
            className={`justify-start sm:justify-center ${itemClass}`}
          >
            <SearchIcon className="h-5 w-5 shrink-0 lg:h-6 lg:w-6" />
            <span className={labelClass}>Search</span>
          </Button>

          <Button
            variant="nav"
            to="/groups"
            onClick={closeMenu}
            aria-current={
              pathname === "/groups" || pathname.startsWith("/groups/")
                ? "page"
                : undefined
            }
            className={`justify-start sm:justify-center ${itemClass}`}
          >
            <GroupsIcon className="h-5 w-5 shrink-0 lg:h-6 lg:w-6" />
            <span className={labelClass}>Groups</span>
          </Button>

          <Button
            variant="primary"
            turf={false}
            onClick={handleCompose}
            className={`mt-1 sm:order-2 sm:mt-0 sm:ml-auto lg:mt-4 lg:ml-0 ${itemClass}`}
          >
            <NewPostIcon className="h-5 w-5 shrink-0" />
            <span className={labelClass}>New post</span>
          </Button>

          <Button
            variant="nav"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className={`justify-start sm:order-3 sm:justify-center lg:mt-auto ${itemClass}`}
          >
            <LogOutIcon className="h-5 w-5 shrink-0 lg:h-6 lg:w-6" />
            <span className={labelClass}>
              {isLoggingOut ? "Logging out..." : "Log out"}
            </span>
          </Button>

          {error && (
            <p
              role="alert"
              className="w-full px-2 text-xs text-red-300 sm:order-4 sm:w-auto lg:w-full"
            >
              {error}
            </p>
          )}
        </div>
      </nav>
      <Button
        variant="primary"
        turf={false}
        aria-label="Create post"
        onClick={handleCompose}
        className="fixed right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-20 h-14 w-14 shadow-xl sm:hidden"
      >
        <PlusIcon className="h-7 w-7" />
      </Button>
    </>
  );
}

export default AppNav;
