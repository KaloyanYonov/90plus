import { Navigate, useLocation } from "react-router";
import Button from "../components/Button";
import GoalkeeperSave from "../components/GoalkeeperSave";
import LoadingStatus from "../components/LoadingStatus";
import { useSession } from "../hooks/useSession";

function LandingPage() {
  const session = useSession();
  const location = useLocation();
  const blockedFrom = (location.state as { from?: string } | null)?.from;

  if (session.loading)
    return <LoadingStatus message="Checking session..." className="p-6" />;
  if (session.error)
    return (
      <p role="alert" className="p-6">
        {session.error}
      </p>
    );
  if (session.authenticated) return <Navigate to="/dashboard" replace />;

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-10 px-5 py-12 md:grid md:grid-cols-2 md:items-center md:gap-16">
      <div>
        <p className="font-display text-6xl font-bold tracking-tight">
          90<span className="text-brand-gradient">+</span>
        </p>
        <h1 className="mt-6 text-4xl leading-tight font-bold sm:text-5xl">
          Football talk that never stops at the whistle.
        </h1>
        {blockedFrom && (
          <p role="status" className="mt-5 text-sm text-ink-soft">
            Log in to open that page.
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button to="/register" variant="primary" size="lg">
            Create your account
          </Button>
          <Button to="/login" size="lg">
            I already have one
          </Button>
        </div>
      </div>

      <GoalkeeperSave className="w-full" />
    </main>
  );
}

export default LandingPage;
