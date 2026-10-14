// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import EditProfilePage from "./EditProfilePage";
import TeamsProvider from "../context/TeamsProvider";
import {
  catalogRoute,
  okJson,
  profile,
  realMadrid,
  stubFetch,
  viewerRoute,
  type FetchRoute,
} from "../test/fixtures";

const profileRoute: FetchRoute = (url) =>
  url.pathname.endsWith(`/users/${profile.id}`)
    ? okJson({ user: profile })
    : null;

const saveRoute: FetchRoute = (url, init) =>
  url.pathname.endsWith("/me/profile") && init?.method === "PATCH"
    ? okJson({})
    : null;

function stubProfileFetch() {
  return stubFetch(viewerRoute, profileRoute, catalogRoute, saveRoute);
}

function openEditProfile() {
  render(
    <MemoryRouter initialEntries={["/profile/edit"]}>
      <TeamsProvider>
        <Routes>
          <Route path="/profile/edit" element={<EditProfilePage />} />
          <Route path="/profile/:id" element={<h1>Profile page</h1>} />
        </Routes>
      </TeamsProvider>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("EditProfilePage", () => {
  it("prefills the profile and saves a team picked from the suggestions", async () => {
    const fetch = stubProfileFetch();
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    expect(screen.getByDisplayValue("Smith")).toBeTruthy();
    expect(screen.getByDisplayValue("Gooner since 2004.")).toBeTruthy();
    expect(
      screen.getByDisplayValue("https://example.com/alex.png"),
    ).toBeTruthy();
    expect(screen.getByAltText("Arsenal FC crest")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Favorite team"), {
      target: { value: "madrid" },
    });
    fireEvent.click(screen.getByRole("option", { name: /Real Madrid CF/ }));

    expect(screen.getByText("Real Madrid CF")).toBeTruthy();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByLabelText("Favorite team")).toHaveProperty("value", "");

    fireEvent.change(screen.getByRole("textbox", { name: /Bio/ }), {
      target: { value: "Updated bio" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await screen.findByRole("heading", { name: "Profile page" });
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "http://localhost:4000/me/profile",
        expect.objectContaining({
          method: "PATCH",
          credentials: "include",
          body: JSON.stringify({
            firstName: "Alex",
            lastName: "Smith",
            bio: "Updated bio",
            profilePictureUrl: "https://example.com/alex.png",
            favoriteTeamId: realMadrid.id,
          }),
        }),
      );
    });
  });

  it("shows no suggestions until something is typed", async () => {
    stubProfileFetch();
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.queryAllByRole("option")).toHaveLength(0);

    fireEvent.change(screen.getByLabelText("Favorite team"), {
      target: { value: "madrid" },
    });
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(screen.getByRole("option", { name: /Real Madrid CF/ })).toBeTruthy();
    expect(screen.queryByRole("option", { name: /Arsenal FC/ })).toBeNull();

    fireEvent.change(screen.getByLabelText("Favorite team"), {
      target: { value: "" },
    });
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("closes the suggestions on Escape and keeps the typed term", async () => {
    stubProfileFetch();
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    const field = screen.getByLabelText("Favorite team");
    fireEvent.change(field, { target: { value: "madrid" } });
    expect(screen.getByRole("listbox")).toBeTruthy();

    fireEvent.keyDown(field, { key: "Escape" });

    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field).toHaveProperty("value", "madrid");
  });

  it("removes the selected team", async () => {
    stubProfileFetch();
    openEditProfile();

    expect(await screen.findByAltText("Arsenal FC crest")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(screen.getByText("No team selected yet.")).toBeTruthy();
    expect(screen.queryByAltText("Arsenal FC crest")).toBeNull();
  });

  it("does not save when Enter is pressed in the team search", async () => {
    const fetch = stubProfileFetch();
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    await userEvent.type(
      screen.getByLabelText("Favorite team"),
      "madrid{Enter}",
    );

    expect(screen.queryByRole("heading", { name: "Profile page" })).toBeNull();
    expect(fetch).not.toHaveBeenCalledWith(
      "http://localhost:4000/me/profile",
      expect.anything(),
    );
    expect(screen.getByRole("option", { name: /Real Madrid CF/ })).toBeTruthy();
  });

  it("keeps you on the form and shows the server error when saving fails", async () => {
    stubFetch(viewerRoute, profileRoute, catalogRoute, (url, init) =>
      url.pathname.endsWith("/me/profile") && init?.method === "PATCH"
        ? Promise.resolve({
            ok: false,
            status: 400,
            json: async () => ({ error: "Favorite team not found" }),
          })
        : null,
    );
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Favorite team not found",
    );
    expect(screen.queryByRole("heading", { name: "Profile page" })).toBeNull();
  });

  it("reports a profile that cannot be loaded", async () => {
    stubFetch(viewerRoute, (url) =>
      url.pathname.endsWith(`/users/${profile.id}`)
        ? Promise.resolve({ ok: false, status: 500, json: async () => ({}) })
        : null,
    );
    openEditProfile();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load your profile. Please try again.",
    );
  });
});
