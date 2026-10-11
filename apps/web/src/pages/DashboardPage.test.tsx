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

function stubCompletedSession(
  logoutResponses: Array<{ ok: boolean } | Error> = [{ ok: true }],
) {
  const fetch = vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/logout")) {
      const result = logoutResponses.shift() ?? { ok: true };
      return result instanceof Error
        ? Promise.reject(result)
        : Promise.resolve(result);
    }
    if (url.endsWith("/me")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          user: {
            onboarded: true,
            first_name: "Alex",
            last_name: "Smith",
            favorite_team_id: 1,
            profile_picture_url: null,
          },
        }),
      });
    }
    if (url.endsWith("/leagues")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          leagues: [
            { id: 1, name: "Premier League", code: "PL" },
            { id: 2, name: "La Liga", code: "PD" },
          ],
        }),
      });
    }
    if (url.endsWith("/teams")) {
      return Promise.resolve({ ok: true, json: async () => ({ teams: [] }) });
    }
    return Promise.resolve({ ok: true });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

it("logs out with cookies and redirects to login", async () => {
  const fetch = stubCompletedSession();
  openDashboard();
  await screen.findByText("Welcome to your dashboard.");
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
    stubCompletedSession(
      failure === "server"
        ? [{ ok: false }, { ok: true }]
        : [new Error("Network unavailable"), { ok: true }],
    );
    openDashboard();
    await screen.findByText("Welcome to your dashboard.");
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not log out. Please try again.",
    );
    expect(screen.getByText("Welcome to your dashboard.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByRole("heading", { name: "Login" })).toBeTruthy();
  },
);

it("requires setup, then confirms before showing the dashboard", async () => {
  const fetch = vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("/me")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({ user: { onboarded: false } }),
      });
    }
    if (url.endsWith("/leagues")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          leagues: [
            { id: 1, name: "Premier League", code: "PL" },
            { id: 2, name: "La Liga", code: "PD" },
          ],
        }),
      });
    }
    if (url.endsWith("/teams")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          teams: [
            {
              id: 7,
              name: "Arsenal FC",
              shortName: "Arsenal",
              tla: "ARS",
              crestUrl: "https://example.com/arsenal.png",
              leagues: [
                { id: 1, name: "Premier League", code: "PL", season: 2026 },
              ],
            },
            {
              id: 8,
              name: "Chelsea FC",
              shortName: "Chelsea",
              tla: "CHE",
              crestUrl: "https://example.com/chelsea.png",
              leagues: [
                { id: 1, name: "Premier League", code: "PL", season: 2026 },
              ],
            },
            {
              id: 9,
              name: "Real Madrid CF",
              shortName: "Real Madrid",
              tla: "RMA",
              crestUrl: "https://example.com/real-madrid.png",
              leagues: [{ id: 2, name: "La Liga", code: "PD", season: 2026 }],
            },
          ],
        }),
      });
    }
    return Promise.resolve({
      ok: true,
      json: async () => ({ user: { onboarded: true } }),
    });
  });
  vi.stubGlobal("fetch", fetch);
  openDashboard();

  await screen.findByRole("dialog");
  expect(screen.queryByText("Welcome to your dashboard.")).toBeNull();

  fireEvent.change(screen.getByLabelText("First name"), {
    target: { value: "Alex" },
  });
  fireEvent.change(screen.getByLabelText("Last name"), {
    target: { value: "Smith" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Choose a team" }));

  fireEvent.click(
    await screen.findByRole("button", { name: "Choose Real Madrid" }),
  );
  expect(screen.getByText("Selected team: Real Madrid CF")).toBeTruthy();

  expect(screen.queryByRole("radio", { name: "Real Madrid CF" })).toBeNull();
  fireEvent.change(screen.getByLabelText("League"), { target: { value: "PD" } });
  expect(screen.getByRole("radio", { name: "Real Madrid CF" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("League"), { target: { value: "PL" } });

  fireEvent.change(screen.getByRole("searchbox", { name: "Search teams" }), {
    target: { value: "ars" },
  });
  expect(screen.getByRole("radio", { name: "Arsenal FC" })).toBeTruthy();
  expect(screen.queryByRole("radio", { name: "Chelsea FC" })).toBeNull();
  expect(
    screen.getByRole("img", { name: "Arsenal FC crest" }).getAttribute("src"),
  ).toBe("https://example.com/arsenal.png");
  fireEvent.click(screen.getByRole("radio", { name: "Arsenal FC" }));
  fireEvent.click(screen.getByRole("button", { name: "Set up profile" }));

  expect(
    await screen.findByRole("heading", { name: "Confirm setup" }),
  ).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/me\/onboarding$/),
    expect.objectContaining({ method: "PATCH" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Confirm setup" }));
  expect(await screen.findByText("Welcome to your dashboard.")).toBeTruthy();
});
