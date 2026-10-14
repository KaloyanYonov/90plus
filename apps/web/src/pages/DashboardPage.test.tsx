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
import TeamsProvider from "../context/TeamsProvider";
import {
  buildPost,
  catalogRoute,
  errJson,
  feedRoute,
  okJson,
  route,
  stubFetch,
  viewerRoute,
} from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const logoutRoute = route("/logout", () => okJson({}));

function openDashboard() {
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <TeamsProvider>
        <Routes>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/login" element={<h1>Login</h1>} />
        </Routes>
      </TeamsProvider>
    </MemoryRouter>,
  );
}

it("shows the feed and a link to your own profile", async () => {
  const fetch = stubFetch(
    viewerRoute,
    catalogRoute,
    feedRoute({
      team: [buildPost({ id: 1, content: "Straight into the top bins" })],
    }),
  );
  openDashboard();

  expect(await screen.findByText("Straight into the top bins")).toBeTruthy();
  const link = await screen.findByRole("link", { name: "My profile" });
  expect(link.getAttribute("href")).toBe("/profile/7");
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/me", {
    credentials: "include",
  });
});

it("hides the profile link when your id cannot be loaded", async () => {
  stubFetch(
    route("/me", () => errJson(500)),
    catalogRoute,
    feedRoute(),
  );
  openDashboard();

  await act(async () => {});
  expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "My profile" })).toBeNull();
});

it("logs out with cookies and redirects to login", async () => {
  const fetch = stubFetch(viewerRoute, catalogRoute, feedRoute(), logoutRoute);
  openDashboard();
  fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

  expect(await screen.findByRole("heading", { name: "Login" })).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/logout", {
    method: "POST",
    credentials: "include",
  });
});

it.each(["server", "network"])(
  "allows retry after a %s logout failure",
  async (failure) => {
    let attempts = 0;
    const failingLogout = route("/logout", () => {
      attempts += 1;
      if (attempts > 1) return okJson({});
      return failure === "server"
        ? errJson(500)
        : Promise.reject(new Error("Network unavailable"));
    });
    stubFetch(viewerRoute, catalogRoute, feedRoute(), failingLogout);
    openDashboard();
    fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not log out. Please try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByRole("heading", { name: "Login" })).toBeTruthy();
  },
);
