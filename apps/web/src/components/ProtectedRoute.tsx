import { Navigate, Outlet, useLocation } from "react-router";
import LoadingStatus from "./LoadingStatus";
import { useSession } from "../hooks/useSession";

function ProtectedRoute() {
  const { loading, authenticated, error } = useSession();
  const location = useLocation();
  if (loading)
    return <LoadingStatus message="Checking session..." className="p-6" />;
  if (error)
    return (
      <p role="alert" className="p-6">
        {error}
      </p>
    );
  return authenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/" replace state={{ from: location.pathname }} />
  );
}

export default ProtectedRoute;
