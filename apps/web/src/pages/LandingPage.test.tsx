// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { useSession } from "../hooks/useSession";
import LandingPage from "./LandingPage";

vi.mock("../hooks/useSession", () => ({ useSession: vi.fn() }));

beforeEach(() => {
  vi.mocked(useSession).mockReturnValue({
    loading: false,
    authenticated: false,
    error: "",
  });
});
afterEach(cleanup);

function openPage(state?: { from: string }) {
  render(
    <MemoryRouter initialEntries={[{ pathname: "/", state }]}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<h1>Feed</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

it("offers both ways in", () => {
  openPage();
  expect(
    screen
      .getByRole("link", { name: "Create your account" })
      .getAttribute("href"),
  ).toBe("/register");
  expect(
    screen
      .getByRole("link", { name: "I already have one" })
      .getAttribute("href"),
  ).toBe("/login");
});

it("explains the redirect only when it came from a protected route", () => {
  openPage();
  expect(screen.queryByRole("status")).toBeNull();

  cleanup();
  openPage({ from: "/profile/7" });
  expect(screen.getByRole("status").textContent).toBe(
    "Log in to open that page.",
  );
});

it("sends a signed-in visitor to the feed", async () => {
  vi.mocked(useSession).mockReturnValue({
    loading: false,
    authenticated: true,
    error: "",
  });
  openPage();
  expect(await screen.findByRole("heading", { name: "Feed" })).toBeTruthy();
});

it("waits for the session check before showing the page", () => {
  vi.mocked(useSession).mockReturnValue({
    loading: true,
    authenticated: false,
    error: "",
  });
  openPage();
  expect(screen.getByRole("status").textContent).toBe("Checking session...");
  expect(
    screen.queryByRole("link", { name: "Create your account" }),
  ).toBeNull();
});
