import { useState, type SubmitEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import Button from "../components/Button";
import { useSession } from "../hooks/useSession";
import {
  validateEmail,
  validateUsername,
  validatePassword,
  validateConfirmPassword,
} from "../utils/validation";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

function RegisterPage() {
  const session = useSession();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const validationErrors = {
    email: validateEmail(form.email),
    username: validateUsername(form.username),
    password: validatePassword(form.password),
    confirmPassword: validateConfirmPassword(
      form.confirmPassword,
      form.password,
    ),
  };
  const isFormValid = !Object.values(validationErrors).some(Boolean);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoading) {
      return;
    }
    setError("");

    setErrors(validationErrors);
    if (!isFormValid) {
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          username: form.username,
          password: form.password,
        }),
      });

      if (res.ok) {
        navigate("/login");
        return;
      }

      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (session.loading) {
    return <p className="p-6">Checking session...</p>;
  }
  if (session.error) {
    return (
      <p role="alert" className="p-6">
        {session.error}
      </p>
    );
  }
  if (session.authenticated) return <Navigate to="/dashboard" replace />;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col m-20 p-10">
      <h1 className="mb-4 text-2xl font-bold">Register</h1>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={(e) => {
              const email = e.target.value;
              setForm({ ...form, email });
              setErrors({ ...errors, email: "" });
            }}
            onBlur={() => {
              setErrors({ ...errors, email: validateEmail(form.email) });
            }}
            className="rounded border border-line bg-raised px-3 py-2 text-ink"
          />
          {errors.email && (
            <span className="text-sm text-red-400">{errors.email}</span>
          )}
        </label>

        <label className="flex flex-col gap-1">
          Username
          <input
            type="text"
            name="username"
            value={form.username}
            onChange={(e) => {
              const username = e.target.value;
              setForm({ ...form, username });
              setErrors({ ...errors, username: "" });
            }}
            onBlur={() => {
              setErrors({
                ...errors,
                username: validateUsername(form.username),
              });
            }}
            className="rounded border border-line bg-raised px-3 py-2 text-ink"
          />
          {errors.username && (
            <span className="text-sm text-red-400">{errors.username}</span>
          )}
        </label>

        <label className="flex flex-col gap-1">
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={(e) => {
              const password = e.target.value;
              setForm({ ...form, password });
              setErrors({ ...errors, password: "", confirmPassword: "" });
            }}
            onBlur={() => {
              setErrors({
                ...errors,
                password: validatePassword(form.password),
                confirmPassword:
                  form.confirmPassword || errors.confirmPassword
                    ? validateConfirmPassword(
                        form.confirmPassword,
                        form.password,
                      )
                    : "",
              });
            }}
            className="rounded border border-line bg-raised px-3 py-2 text-ink"
          />
          {errors.password && (
            <span className="text-sm text-red-400">{errors.password}</span>
          )}
        </label>

        <label className="flex flex-col gap-1">
          Confirm password
          <input
            type="password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={(e) => {
              const confirmPassword = e.target.value;
              setForm({ ...form, confirmPassword });
              setErrors({ ...errors, confirmPassword: "" });
            }}
            onBlur={() => {
              setErrors({
                ...errors,
                confirmPassword: validateConfirmPassword(
                  form.confirmPassword,
                  form.password,
                ),
              });
            }}
            className="rounded border border-line bg-raised px-3 py-2 text-ink"
          />
          {errors.confirmPassword && (
            <span className="text-sm text-red-400">
              {errors.confirmPassword}
            </span>
          )}
        </label>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <Button
          type="submit"
          variant="primary"
          disabled={!isFormValid || isLoading}
          aria-busy={isLoading}
        >
          {isLoading && (
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
            />
          )}
          {isLoading ? "Registering..." : "Register"}
        </Button>
      </form>

      <p className="mt-4 text-sm">
        Already have an account?{" "}
        <Link to="/login" className="underline">
          Log in
        </Link>
      </p>
    </main>
  );
}

export default RegisterPage;
