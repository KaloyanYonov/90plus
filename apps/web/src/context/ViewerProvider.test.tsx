// @vitest-environment jsdom
import "../test/dialogStub";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import TeamsProvider from "./TeamsProvider";
import ViewerProvider from "./ViewerProvider";
import {
  catalogRoute,
  errJson,
  okJson,
  profile,
  realMadrid,
  stubFetch,
  viewer,
  viewerProfileRoute,
  viewerRoute,
  type FetchRoute,
} from "../test/fixtures";

const PROFILE_URL = "http://localhost:4000/me/profile";

const pendingViewerRoute: FetchRoute = (url) =>
  url.pathname.endsWith("/me")
    ? okJson({ user: { ...viewer, onboardingCompleted: false } })
    : null;

const newProfileRoute: FetchRoute = (url) =>
  url.pathname.endsWith(`/users/${viewer.id}`)
    ? okJson({
        user: {
          ...profile,
          firstName: null,
          lastName: null,
          bio: null,
          profilePictureUrl: null,
          favoriteTeam: null,
        },
      })
    : null;

const saveRoute: FetchRoute = (url, init) =>
  url.pathname.endsWith("/me/profile") && init?.method === "PATCH"
    ? okJson({})
    : null;

function openApp() {
  render(
    <TeamsProvider>
      <ViewerProvider>
        <h1>Dashboard</h1>
      </ViewerProvider>
    </TeamsProvider>,
  );
}

const welcome = () =>
  screen.queryByRole("dialog", { name: "Welcome to 90plus!" });

const saveButton = () =>
  screen.getByRole("button", { name: "Save and continue" });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("onboarding", () => {
  it("saves the name and team entered on first login", async () => {
    const fetch = stubFetch(
      pendingViewerRoute,
      newProfileRoute,
      catalogRoute,
      saveRoute,
    );
    openApp();

    await screen.findByRole("dialog", { name: "Welcome to 90plus!" });
    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: " Alex " },
    });
    fireEvent.change(screen.getByLabelText("Favorite team"), {
      target: { value: "madrid" },
    });
    fireEvent.click(
      await screen.findByRole("option", { name: /Real Madrid CF/ }),
    );
    fireEvent.click(saveButton());

    await waitFor(() => expect(welcome()).toBeNull());
    expect(fetch).toHaveBeenCalledWith(
      PROFILE_URL,
      expect.objectContaining({
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify({
          onboardingCompleted: true,
          firstName: "Alex",
          lastName: null,
          favoriteTeamId: realMadrid.id,
        }),
      }),
    );
  });

  it("completes onboarding without sending any profile fields when skipped", async () => {
    const fetch = stubFetch(
      pendingViewerRoute,
      newProfileRoute,
      catalogRoute,
      saveRoute,
    );
    openApp();

    await screen.findByRole("dialog", { name: "Welcome to 90plus!" });
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));

    await waitFor(() => expect(welcome()).toBeNull());
    expect(fetch).toHaveBeenCalledWith(
      PROFILE_URL,
      expect.objectContaining({
        body: JSON.stringify({ onboardingCompleted: true }),
      }),
    );
  });

  it("cannot be saved while empty or dismissed from the outside", async () => {
    const fetch = stubFetch(
      pendingViewerRoute,
      newProfileRoute,
      catalogRoute,
      saveRoute,
    );
    openApp();

    const dialog = await screen.findByRole("dialog", {
      name: "Welcome to 90plus!",
    });
    expect(saveButton()).toHaveProperty("disabled", true);

    fireEvent(dialog, new Event("cancel"));
    fireEvent.mouseDown(dialog);

    expect(welcome()).toBeTruthy();
    expect(fetch).not.toHaveBeenCalledWith(PROFILE_URL, expect.anything());

    fireEvent.change(screen.getByLabelText("Last name"), {
      target: { value: "  " },
    });
    expect(saveButton()).toHaveProperty("disabled", true);

    fireEvent.change(screen.getByLabelText("Last name"), {
      target: { value: "Smith" },
    });
    expect(saveButton()).toHaveProperty("disabled", false);
  });

  it("stays open with the server error when completing it fails", async () => {
    stubFetch(pendingViewerRoute, newProfileRoute, catalogRoute, (url, init) =>
      url.pathname.endsWith("/me/profile") && init?.method === "PATCH"
        ? errJson(500, { error: "Could not save your profile" })
        : null,
    );
    openApp();

    await screen.findByRole("dialog", { name: "Welcome to 90plus!" });
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not save your profile",
    );
    expect(welcome()).toBeTruthy();
  });

  it("never opens for a user who has completed it", async () => {
    const fetch = stubFetch(viewerRoute, viewerProfileRoute, catalogRoute);
    openApp();

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        `http://localhost:4000/users/${viewer.id}`,
        expect.anything(),
      ),
    );
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(welcome()).toBeNull();
  });
});
