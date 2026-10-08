// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import DashboardPage from "./DashboardPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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

it("logs out with cookies and redirects to login", async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true });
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
    const fetch = vi.fn();
    if (failure === "server") fetch.mockResolvedValueOnce({ ok: false });
    else fetch.mockRejectedValueOnce(new Error("Network unavailable"));
    fetch.mockResolvedValueOnce({ ok: true });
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
