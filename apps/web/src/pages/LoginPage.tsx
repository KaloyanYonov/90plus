import { useState, type SubmitEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import Button from "../components/Button";
import LoadingStatus from "../components/LoadingStatus";
import TextField from "../components/TextField";
import AuthLayout from "../components/layout/AuthLayout";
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
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to catch up on the latest takes."
      footer={
        <>
          New to 90+?{" "}
          <Link
            to="/register"
            className="font-semibold text-brand-300 hover:text-brand-200"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isLoading || !isFormValid}
          className="mt-1 w-full"
        >
          {isLoading ? "Logging in..." : "Log in"}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default LoginPage;
