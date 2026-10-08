import { Navigate, Outlet } from "react-router";
import { useSession } from "../hooks/useSession";

function ProtectedRoute() {
  const { loading, authenticated, error } = useSession();
  if (loading) return <p className="p-6">Checking session...</p>;
  if (error)
    return (
      <p role="alert" className="p-6">
        {error}
      </p>
    );
  return authenticated ? <Outlet /> : <Navigate to="/login" replace />;
}

export default ProtectedRoute;
