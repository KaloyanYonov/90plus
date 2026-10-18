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
import AppLayout from "./AppLayout";
import {
  errJson,
  okJson,
  route,
  stubFetch,
  viewerRoute,
} from "../../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const logoutRoute = route("/logout", () => okJson({}));

function openLayout(initialPath = "/dashboard") {
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<h1>Feed</h1>} />
          <Route path="/profile/:id" element={<h1>Profile</h1>} />
        </Route>
        <Route path="/login" element={<h1>Login</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

it("links to the feed and to your own profile", async () => {
  const fetch = stubFetch(viewerRoute);
  openLayout();

  const profile = await screen.findByRole("link", { name: "My profile" });
  expect(profile.getAttribute("href")).toBe("/profile/7");
  expect(screen.getByRole("link", { name: "Feed" }).getAttribute("href")).toBe(
    "/dashboard",
  );
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/me", {
    credentials: "include",
  });
});

it("marks the current page", async () => {
  stubFetch(viewerRoute);
  openLayout("/profile/7");

  const profile = await screen.findByRole("link", { name: "My profile" });
  expect(profile.getAttribute("aria-current")).toBe("page");
  expect(
    screen.getByRole("link", { name: "Feed" }).getAttribute("aria-current"),
  ).toBeNull();
});

it("hides the profile link when your id cannot be loaded", async () => {
  stubFetch(route("/me", () => errJson(500)));
  openLayout();

  await act(async () => {});
  expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "My profile" })).toBeNull();
});

it("logs out with cookies and redirects to login", async () => {
  const fetch = stubFetch(viewerRoute, logoutRoute);
  openLayout();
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
    stubFetch(viewerRoute, failingLogout);
    openLayout();
    fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not log out. Please try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByRole("heading", { name: "Login" })).toBeTruthy();
  },
);
