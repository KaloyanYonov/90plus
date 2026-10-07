import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [touched, setTouched] = useState({
    email: false,
    username: false,
    password: false,
    confirmPassword: false,
  });
  const [error, setError] = useState("");

  const usernameLength = form.username.trim().length;
  const errors = {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
      ? ""
      : "Enter a valid email address",
    username:
      usernameLength >= 3 && usernameLength <= 20
        ? ""
        : "Username must be 3-20 characters",
    password:
      form.password.length >= 6 ? "" : "Password must be at least 6 characters",
    confirmPassword:
      form.confirmPassword === form.password ? "" : "Passwords do not match",
  };

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setTouched({ ...touched, [name]: true });
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    setTouched({
      email: true,
      username: true,
      password: true,
      confirmPassword: true,
    });
    if (
      errors.email ||
      errors.username ||
      errors.password ||
      errors.confirmPassword
    ) {
      return;
    }

    try {
      const res = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The server doesn't need confirmPassword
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
    }
  }

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Register</h1>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            className="rounded border px-3 py-2"
          />
          {touched.email && errors.email && (
            <span className="text-sm text-red-600">{errors.email}</span>
          )}
        </label>

        <label className="flex flex-col gap-1">
          Username
          <input
            type="text"
            name="username"
            value={form.username}
            onChange={handleChange}
            className="rounded border px-3 py-2"
          />
          {touched.username && errors.username && (
            <span className="text-sm text-red-600">{errors.username}</span>
          )}
        </label>

        <label className="flex flex-col gap-1">
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            className="rounded border px-3 py-2"
          />
          {touched.password && errors.password && (
            <span className="text-sm text-red-600">{errors.password}</span>
          )}
        </label>

        <label className="flex flex-col gap-1">
          Confirm password
          <input
            type="password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={handleChange}
            className="rounded border px-3 py-2"
          />
          {touched.confirmPassword && errors.confirmPassword && (
            <span className="text-sm text-red-600">
              {errors.confirmPassword}
            </span>
          )}
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Register
        </button>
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
