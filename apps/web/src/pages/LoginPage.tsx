import { useState, type SubmitEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import Button from "../components/Button";
import { useSession } from "../hooks/useSession";
import { validateEmail } from "../utils/validation";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

function LoginPage() {
  const session = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const isFormValid = !validateEmail(email) && password.length > 0;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading || !isFormValid) return;
    setError("");
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const body = await response.json();
        setError(body.error ?? "Could not log in. Please try again.");
        return;
      }
      navigate("/dashboard", { replace: true });
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (session.loading) return <p className="p-6">Checking session...</p>;
  if (session.error)
    return (
      <p role="alert" className="p-6">
        {session.error}
      </p>
    );
  if (session.authenticated) return <Navigate to="/dashboard" replace />;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col m-20 p-10">
      <h1 className="mb-4 text-2xl font-bold">Login</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rounded border border-line bg-raised px-3 py-2 text-ink"
          />
        </label>
        <label className="flex flex-col gap-1">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="rounded border border-line bg-raised px-3 py-2 text-ink"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          disabled={isLoading || !isFormValid}
        >
          {isLoading ? "Logging in..." : "Log in"}
        </Button>
      </form>
      <Link to="/register" className="mt-4 block underline">
        Register
      </Link>
    </main>
  );
}

export default LoginPage;
