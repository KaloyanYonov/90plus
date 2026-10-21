import { useState, type SubmitEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import Button from "../components/Button";
import LoadingStatus from "../components/LoadingStatus";
import TextField from "../components/TextField";
import AuthLayout from "../components/layout/AuthLayout";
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
    return <LoadingStatus message="Checking session..." className="p-6" />;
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
    <AuthLayout
      title="Create your account"
      subtitle="Join the conversation around your club in under a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-brand-300 hover:text-brand-200"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <TextField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          error={errors.email}
          onChange={(e) => {
            const email = e.target.value;
            setForm({ ...form, email });
            setErrors({ ...errors, email: "" });
          }}
          onBlur={() => {
            setErrors({ ...errors, email: validateEmail(form.email) });
          }}
        />

        <TextField
          label="Username"
          type="text"
          name="username"
          autoComplete="username"
          placeholder="3-20 characters"
          value={form.username}
          error={errors.username}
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
        />

        <TextField
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 6 characters"
          value={form.password}
          error={errors.password}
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
                  ? validateConfirmPassword(form.confirmPassword, form.password)
                  : "",
            });
          }}
        />

        <TextField
          label="Confirm password"
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={form.confirmPassword}
          error={errors.confirmPassword}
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
        />

        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!isFormValid || isLoading}
          aria-busy={isLoading}
          className="mt-1 w-full"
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
    </AuthLayout>
  );
}

export default RegisterPage;
