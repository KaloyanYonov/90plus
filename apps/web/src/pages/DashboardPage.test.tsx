// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import DashboardPage from "./DashboardPage";
import { toUrl } from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const VIEWER = { id: 7, email: "viewer@example.com", username: "kalo" };

function currentUserResponse() {
  return Promise.resolve({ ok: true, json: async () => ({ user: VIEWER }) });
}

function openDashboard() {
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/login" element={<h1>Login</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

it("links to your own profile once your id is known", async () => {
  const fetch = vi.fn(() => currentUserResponse());
  vi.stubGlobal("fetch", fetch);
  openDashboard();

  const link = await screen.findByRole("link", { name: "My profile" });
  expect(link.getAttribute("href")).toBe("/profile/7");
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/me", {
    credentials: "include",
  });
});

it("hides the profile link when your id cannot be loaded", async () => {
  const fetch = vi.fn(() => Promise.resolve({ ok: false, status: 500 }));
  vi.stubGlobal("fetch", fetch);
  openDashboard();

  await act(async () => {});
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Welcome to your dashboard.")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "My profile" })).toBeNull();
});

it("logs out with cookies and redirects to login", async () => {
  const fetch = vi.fn((input: RequestInfo | URL) =>
    toUrl(input).pathname.endsWith("/me")
      ? currentUserResponse()
      : Promise.resolve({ ok: true }),
  );
  vi.stubGlobal("fetch", fetch);
  openDashboard();
  fireEvent.click(screen.getByRole("button", { name: "Log out" }));
  expect(await screen.findByRole("heading", { name: "Login" })).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/logout$/), {
    method: "POST",
    credentials: "include",
  });
});

it.each(["server", "network"])(
  "allows retry after a %s failure",
  async (failure) => {
    let logoutAttempts = 0;
    const fetch = vi.fn((input: RequestInfo | URL) => {
      if (toUrl(input).pathname.endsWith("/me")) return currentUserResponse();
      logoutAttempts += 1;
      if (logoutAttempts > 1) return Promise.resolve({ ok: true });
      return failure === "server"
        ? Promise.resolve({ ok: false })
        : Promise.reject(new Error("Network unavailable"));
    });
    vi.stubGlobal("fetch", fetch);
    openDashboard();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not log out. Please try again.",
    );
    expect(screen.getByText("Welcome to your dashboard.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByRole("heading", { name: "Login" })).toBeTruthy();
  },
);
