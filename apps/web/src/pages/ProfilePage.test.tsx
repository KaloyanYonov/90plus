// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import ProfilePage from "./ProfilePage";
import { toUrl } from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const VIEWER_ID = 7;

const arsenal = {
  id: 10,
  name: "Arsenal FC",
  shortName: "Arsenal",
  tla: "ARS",
  crestUrl: "https://example.com/arsenal.png",
};

type FetchedProfile = Record<string, unknown> | null;

function stubFetch(profile: FetchedProfile) {
  const fetch = vi.fn((input: RequestInfo | URL) => {
    if (toUrl(input).pathname.endsWith("/me")) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          user: {
            id: VIEWER_ID,
            email: "viewer@example.com",
            username: "kalo",
          },
        }),
      });
    }
    if (profile === null) {
      return Promise.resolve({
        ok: false,
        status: 404,
        json: async () => ({ error: "User not found" }),
      });
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => ({ user: profile }),
    });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function openProfile(id: string | number) {
  render(
    <MemoryRouter initialEntries={[`/profile/${id}`]}>
      <Routes>
        <Route path="/profile/:id" element={<ProfilePage />} />
        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ProfilePage", () => {
  it("shows your own fully set up profile with an Edit profile link", async () => {
    const fetch = stubFetch({
      id: VIEWER_ID,
      username: "kalo",
      firstName: "Alex",
      lastName: "Smith",
      bio: "Gooner since 2004.",
      profilePictureUrl: "https://example.com/alex.png",
      coverPictureUrl: "https://example.com/cover.png",
      favoriteTeam: arsenal,
    });
    openProfile(VIEWER_ID);

    expect(
      await screen.findByRole("heading", { name: "Alex Smith" }),
    ).toBeTruthy();
    expect(screen.getByText("@kalo")).toBeTruthy();
    expect(
      screen
        .getByRole("img", { name: "Alex Smith profile picture" })
        .getAttribute("src"),
    ).toBe("https://example.com/alex.png");
    expect(
      screen
        .getByRole("img", { name: "Alex Smith cover picture" })
        .getAttribute("src"),
    ).toBe("https://example.com/cover.png");
    expect(screen.getByText("Gooner since 2004.")).toBeTruthy();
    expect(screen.getByText("Arsenal FC")).toBeTruthy();
    expect(
      screen.getByRole("img", { name: "Arsenal FC crest" }).getAttribute("src"),
    ).toBe("https://example.com/arsenal.png");

    expect(screen.getByRole("link", { name: "Edit profile" })).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith(
      `http://localhost:4000/users/${VIEWER_ID}`,
      { credentials: "include" },
    );
  });

  it("wraps a long unbroken bio instead of overflowing", async () => {
    const bio = "x".repeat(200);
    stubFetch({
      id: 9,
      username: "ivan",
      firstName: "Ivan",
      lastName: "Petrov",
      bio,
      profilePictureUrl: null,
      favoriteTeam: null,
    });
    openProfile(9);

    const bioText = await screen.findByText(bio);
    expect(bioText.className).toContain("break-words");
  });

  it("falls back to placeholders and hides the Edit button on someone else's profile", async () => {
    stubFetch({
      id: 9,
      username: "ivan",
      firstName: null,
      lastName: null,
      bio: null,
      profilePictureUrl: null,
      favoriteTeam: null,
    });
    openProfile(9);

    expect(
      await screen.findByRole("heading", { name: "No Name #9" }),
    ).toBeTruthy();
    expect(screen.getByText("@ivan")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit profile" })).toBeNull();
    expect(screen.queryByAltText(/cover picture/)).toBeNull();
    expect(screen.getByText("Favourite team")).toBeTruthy();
    expect(screen.getByText("Neutral")).toBeTruthy();
    expect(screen.getByText("This user doesn't have a bio yet.")).toBeTruthy();
    expect(
      screen.getByRole("img", { name: "No Name #9 profile picture" })
        .textContent,
    ).toBe("NN");
  });

  it("shows the Edit link beside the placeholders on your own profile", async () => {
    stubFetch({
      id: VIEWER_ID,
      username: "kalo",
      firstName: null,
      lastName: null,
      bio: null,
      profilePictureUrl: null,
      favoriteTeam: null,
    });
    openProfile(VIEWER_ID);

    expect(
      await screen.findByRole("heading", { name: `No Name #${VIEWER_ID}` }),
    ).toBeTruthy();
    expect(screen.getByText("@kalo")).toBeTruthy();
    expect(screen.getByText("Neutral")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Edit profile" })).toBeTruthy();
  });

  it("falls back to initials when the picture fails to load", async () => {
    stubFetch({
      id: 9,
      username: "ivan",
      firstName: "Ivan",
      lastName: "Petrov",
      bio: null,
      profilePictureUrl: "https://example.com/missing.png",
      favoriteTeam: null,
    });
    openProfile(9);

    const picture = await screen.findByRole("img", {
      name: "Ivan Petrov profile picture",
    });
    fireEvent.error(picture);
    expect(
      screen.getByRole("img", { name: "Ivan Petrov profile picture" })
        .textContent,
    ).toBe("IP");
  });

  it("reports a missing profile and a malformed id", async () => {
    stubFetch(null);
    openProfile(404);
    expect(
      await screen.findByText("This profile does not exist."),
    ).toBeTruthy();

    cleanup();
    const fetch = stubFetch(null);
    openProfile("abc");
    expect(
      await screen.findByText("This profile does not exist."),
    ).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows an error when the profile cannot be loaded", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    vi.stubGlobal("fetch", fetch);
    openProfile(VIEWER_ID);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load this profile. Please reload to try again.",
    );
  });
});
