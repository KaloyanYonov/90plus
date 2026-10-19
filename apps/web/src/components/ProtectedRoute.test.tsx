// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { useSession } from "../hooks/useSession";
import ProtectedRoute from "./ProtectedRoute";

vi.mock("../hooks/useSession", () => ({ useSession: vi.fn() }));

beforeEach(() => {
  vi.mocked(useSession).mockReturnValue({
    loading: false,
    authenticated: false,
    error: "",
  });
});
afterEach(cleanup);

function Welcome() {
  const { state } = useLocation();
  return (
    <>
      <h1>Welcome</h1>
      <p>from: {(state as { from?: string } | null)?.from}</p>
    </>
  );
}

function openRoute() {
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<p>Dashboard</p>} />
        </Route>
        <Route path="/" element={<Welcome />} />
      </Routes>
    </MemoryRouter>,
  );
}

it("shows loading while checking the session", () => {
  vi.mocked(useSession).mockReturnValue({
    loading: true,
    authenticated: false,
    error: "",
  });
  openRoute();
  expect(screen.getByText("Checking session...")).toBeTruthy();
  expect(screen.queryByText("Dashboard")).toBeNull();
});

it("renders the protected page when authenticated", () => {
  vi.mocked(useSession).mockReturnValue({
    loading: false,
    authenticated: true,
    error: "",
  });
  openRoute();
  expect(screen.getByText("Dashboard")).toBeTruthy();
});

it("redirects to the opening page when unauthenticated", async () => {
  openRoute();
  expect(await screen.findByRole("heading", { name: "Welcome" })).toBeTruthy();
  expect(screen.getByText("from: /dashboard")).toBeTruthy();
});

it("shows session errors without redirecting", () => {
  vi.mocked(useSession).mockReturnValue({
    loading: false,
    authenticated: false,
    error: "Session unavailable",
  });
  openRoute();
  expect(screen.getByRole("alert").textContent).toBe("Session unavailable");
  expect(screen.queryByRole("heading", { name: "Welcome" })).toBeNull();
});
