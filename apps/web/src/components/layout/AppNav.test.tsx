// @vitest-environment jsdom
import "../../test/dialogStub";
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import AppLayout from "./AppLayout";
import TeamsProvider from "../../context/TeamsProvider";
import {
  buildPost,
  catalogRoute,
  errJson,
  okJson,
  route,
  sessionRoutes,
  stubFetch,
  unreadCountRoute,
} from "../../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const logoutRoute = route("/logout", () => okJson({}));

function openLayout(initialPath = "/dashboard") {
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <TeamsProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<h1>Feed</h1>} />
            <Route path="/my-team" element={<h1>My team</h1>} />
            <Route path="/predictions" element={<h1>Predictions</h1>} />
            <Route path="/badges" element={<h1>Badges</h1>} />
            <Route path="/notifications" element={<h1>Notifications</h1>} />
            <Route path="/search" element={<h1>Search</h1>} />
            <Route path="/groups" element={<h1>Groups</h1>} />
            <Route path="/posts/:id" element={<h1>Post page</h1>} />
            <Route path="/profile/:id" element={<h1>Profile</h1>} />
          </Route>
          <Route path="/" element={<h1>Welcome</h1>} />
        </Routes>
      </TeamsProvider>
    </MemoryRouter>,
  );
}

it("links to the feed and to your own profile", async () => {
  const fetch = stubFetch(...sessionRoutes);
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
  stubFetch(...sessionRoutes);
  openLayout("/profile/7");

  const profile = await screen.findByRole("link", { name: "My profile" });
  expect(profile.getAttribute("aria-current")).toBe("page");
  expect(
    screen.getByRole("link", { name: "Feed" }).getAttribute("aria-current"),
  ).toBeNull();
});

it("opens the search page from the navbar", async () => {
  stubFetch(...sessionRoutes);
  openLayout();

  const search = await screen.findByRole("link", { name: "Search" });
  expect(search.getAttribute("href")).toBe("/search");
  expect(search.getAttribute("aria-current")).toBeNull();

  fireEvent.click(search);
  expect(await screen.findByRole("heading", { name: "Search" })).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Search" }).getAttribute("aria-current"),
  ).toBe("page");
});

it("opens groups from the navbar and marks it active", async () => {
  stubFetch(...sessionRoutes);
  openLayout();
  fireEvent.click(await screen.findByRole("link", { name: "Groups" }));
  expect(await screen.findByRole("heading", { name: "Groups" })).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Groups" }).getAttribute("aria-current"),
  ).toBe("page");
});

it("opens My team from the mobile menu, closes the menu and marks it active", async () => {
  stubFetch(...sessionRoutes);
  openLayout();
  fireEvent.click(
    await screen.findByRole("button", { name: "Open navigation menu" }),
  );
  const link = screen.getByRole("link", { name: "My team" });
  expect(link.getAttribute("href")).toBe("/my-team");
  fireEvent.click(link);
  expect(await screen.findByRole("heading", { name: "My team" })).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "My team" }).getAttribute("aria-current"),
  ).toBe("page");
  expect(
    screen
      .getByRole("button", { name: "Open navigation menu" })
      .getAttribute("aria-expanded"),
  ).toBe("false");
});

it("opens Predictions from the navbar and marks it active", async () => {
  stubFetch(...sessionRoutes);
  openLayout();
  const link = await screen.findByRole("link", { name: "Predictions" });
  expect(link.getAttribute("href")).toBe("/predictions");
  fireEvent.click(link);
  expect(
    await screen.findByRole("heading", { name: "Predictions" }),
  ).toBeTruthy();
  expect(
    screen
      .getByRole("link", { name: "Predictions" })
      .getAttribute("aria-current"),
  ).toBe("page");
});

it("opens Badges from the navbar and marks it active", async () => {
  stubFetch(...sessionRoutes);
  openLayout();
  fireEvent.click(await screen.findByRole("link", { name: "Badges" }));
  expect(await screen.findByRole("heading", { name: "Badges" })).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Badges" }).getAttribute("aria-current"),
  ).toBe("page");
});

it("shows the unread count on the bell in the bar and opens notifications", async () => {
  stubFetch(...sessionRoutes, unreadCountRoute(12));
  openLayout();

  const bell = await screen.findByRole("link", {
    name: "Notifications, 12 unread",
  });
  expect(bell.getAttribute("href")).toBe("/notifications");
  expect(within(bell).getByText("9+")).toBeTruthy();
  const toggle = screen.getByRole("button", { name: "Open navigation menu" });
  const menu = document.getElementById(toggle.getAttribute("aria-controls")!)!;
  expect(menu.contains(bell)).toBe(false);

  fireEvent.click(bell);
  expect(
    await screen.findByRole("heading", { name: "Notifications" }),
  ).toBeTruthy();
  expect(bell.getAttribute("aria-current")).toBe("page");
});

it("shows a plain bell when nothing is unread", async () => {
  stubFetch(...sessionRoutes, unreadCountRoute(0));
  openLayout();

  expect(
    await screen.findByRole("link", { name: "Notifications" }),
  ).toBeTruthy();
});

it("hides the profile link when your id cannot be loaded", async () => {
  stubFetch(route("/me", () => errJson(500)));
  openLayout();

  await act(async () => {});
  expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "My profile" })).toBeNull();
});

it("logs out with cookies and redirects to the opening page", async () => {
  const fetch = stubFetch(...sessionRoutes, logoutRoute);
  openLayout();
  fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

  expect(await screen.findByRole("heading", { name: "Welcome" })).toBeTruthy();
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
    stubFetch(...sessionRoutes, failingLogout);
    openLayout();
    fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not log out. Please try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(
      await screen.findByRole("heading", { name: "Welcome" }),
    ).toBeTruthy();
  },
);

it("opens the composer from the navbar on any page and shows the new post", async () => {
  const published = buildPost({ id: 99, content: "Posted from the navbar" });
  stubFetch(
    ...sessionRoutes,
    catalogRoute,
    route("/posts", () => okJson({ post: published })),
  );
  openLayout("/profile/7");

  fireEvent.click(await screen.findByRole("button", { name: "New post" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("What's on your mind?"), {
    target: { value: "Posted from the navbar" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Post" }));

  expect(
    await screen.findByRole("heading", { name: "Post page" }),
  ).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("discards the navbar composer without posting", async () => {
  stubFetch(...sessionRoutes, catalogRoute);
  openLayout();

  fireEvent.click(await screen.findByRole("button", { name: "New post" }));
  expect(
    within(screen.getByRole("dialog")).getByRole("form", {
      name: "Create post",
    }),
  ).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("toggles the mobile navigation and closes it with Escape", async () => {
  stubFetch(...sessionRoutes);
  openLayout();
  await screen.findByRole("link", { name: "My profile" });

  const toggle = screen.getByRole("button", { name: "Open navigation menu" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(
    document.getElementById(toggle.getAttribute("aria-controls")!)?.textContent,
  ).toContain("Log out");

  fireEvent.keyDown(toggle, { key: "Escape" });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");

  fireEvent.click(toggle);
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
});

it("keeps the profile link in the bar instead of the burger menu", async () => {
  stubFetch(...sessionRoutes);
  openLayout();

  const profile = await screen.findByRole("link", { name: "My profile" });
  const toggle = screen.getByRole("button", { name: "Open navigation menu" });
  const menu = document.getElementById(toggle.getAttribute("aria-controls")!)!;

  expect(menu.contains(profile)).toBe(false);
  expect(menu.textContent).not.toContain("My profile");
  expect(menu.textContent).toContain("Feed");
  expect(menu.textContent).toContain("Search");
});

it("closes the mobile navigation when following a link or clicking outside", async () => {
  stubFetch(...sessionRoutes);
  openLayout();
  const profile = await screen.findByRole("link", { name: "My profile" });
  const toggle = screen.getByRole("button", { name: "Open navigation menu" });

  fireEvent.click(toggle);
  fireEvent.click(profile);
  expect(await screen.findByRole("heading", { name: "Profile" })).toBeTruthy();
  expect(toggle.getAttribute("aria-expanded")).toBe("false");

  fireEvent.click(toggle);
  fireEvent.click(screen.getByTestId("nav-backdrop"));
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
});

it("opens the composer from the floating button and publishes a post", async () => {
  const published = buildPost({
    id: 99,
    content: "Posted from the plus button",
  });
  stubFetch(
    ...sessionRoutes,
    catalogRoute,
    route("/posts", () => okJson({ post: published })),
  );
  openLayout("/profile/7");
  await screen.findByRole("link", { name: "My profile" });

  fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
  fireEvent.click(screen.getByRole("button", { name: "Create post" }));
  expect(
    screen
      .getByRole("button", { name: "Open navigation menu" })
      .getAttribute("aria-expanded"),
  ).toBe("false");
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("What's on your mind?"), {
    target: { value: published.content },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Post" }));

  expect(
    await screen.findByRole("heading", { name: "Post page" }),
  ).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
});
