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
} from "../test/fixtures";

const profileRoute = (url: string) =>
  url.endsWith(`/users/${profile.id}`) ? okJson({ user: profile }) : null;

const saveRoute = (url: string, init?: RequestInit) =>
  url.endsWith("/me/profile") && init?.method === "PATCH" ? okJson({}) : null;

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
  it("prefills the profile and saves a team picked from the list", async () => {
    const fetch = stubProfileFetch();
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    expect(screen.getByDisplayValue("Smith")).toBeTruthy();
    expect(screen.getByDisplayValue("Gooner since 2004.")).toBeTruthy();
    expect(
      screen.getByDisplayValue("https://example.com/alex.png"),
    ).toBeTruthy();
    expect(screen.getByText("Selected: Arsenal FC")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Search teams"), {
      target: { value: "madrid" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Real Madrid CF/ }));
    expect(screen.getByText("Selected: Real Madrid CF")).toBeTruthy();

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

  it("does not save when Enter is pressed in the team search", async () => {
    const fetch = stubProfileFetch();
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    await userEvent.type(
      screen.getByLabelText("Search teams"),
      "madrid{Enter}",
    );

    expect(screen.queryByRole("heading", { name: "Profile page" })).toBeNull();
    expect(fetch).not.toHaveBeenCalledWith(
      "http://localhost:4000/me/profile",
      expect.anything(),
    );
    expect(screen.getByText("Real Madrid CF")).toBeTruthy();
  });

  it("keeps you on the form and shows the server error when saving fails", async () => {
    stubFetch(viewerRoute, profileRoute, catalogRoute, (url, init) =>
      url.endsWith("/me/profile") && init?.method === "PATCH"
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
      url.endsWith(`/users/${profile.id}`)
        ? Promise.resolve({ ok: false, status: 500, json: async () => ({}) })
        : null,
    );
    openEditProfile();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load your profile. Please try again.",
    );
  });
});
