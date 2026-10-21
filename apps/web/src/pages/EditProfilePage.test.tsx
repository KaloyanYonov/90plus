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
import ProfileSummaryCard from "../components/profile/ProfileSummaryCard";
import TeamsProvider from "../context/TeamsProvider";
import ViewerProvider from "../context/ViewerProvider";
import {
  catalogRoute,
  errJson,
  okJson,
  profile,
  realMadrid,
  stubFetch,
  stubObjectUrls,
  viewerRoute,
  type FetchRoute,
} from "../test/fixtures";

const COVER_URL = "https://res.cloudinary.com/demo/image/upload/v2/cover.png";

stubObjectUrls();

function imageRoute(image: string, respond: () => ReturnType<typeof okJson>) {
  return ((url, init) =>
    url.pathname.endsWith(`/images/${image}`) && init?.method === "POST"
      ? respond()
      : null) satisfies FetchRoute;
}

function save() {
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
}

function pick(label: string, file: File) {
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });
}

const pngFile = (name = "alex.png", type = "image/png") =>
  new File(["binary"], name, { type });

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
        <ViewerProvider>
          <Routes>
            <Route path="/profile/edit" element={<EditProfilePage />} />
            <Route
              path="/profile/:id"
              element={
                <>
                  <h1>Profile page</h1>
                  <ProfileSummaryCard />
                </>
              }
            />
          </Routes>
        </ViewerProvider>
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
      screen.getByAltText("Alex Smith profile picture").getAttribute("src"),
    ).toBe("https://example.com/alex.png");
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
            coverPictureUrl: null,
            favoriteTeamId: realMadrid.id,
          }),
        }),
      );
    });
  });

  it("shows the saved changes in your profile card without a reload", async () => {
    let saved = profile;
    stubFetch(
      viewerRoute,
      (url) =>
        url.pathname.endsWith(`/users/${profile.id}`)
          ? okJson({ user: saved })
          : null,
      catalogRoute,
      (url, init) => {
        if (!url.pathname.endsWith("/me/profile") || init?.method !== "PATCH")
          return null;
        saved = { ...profile, firstName: "Alexander" };
        return okJson({});
      },
    );
    openEditProfile();

    fireEvent.change(await screen.findByDisplayValue("Alex"), {
      target: { value: "Alexander" },
    });
    save();

    await screen.findByRole("heading", { name: "Profile page" });
    expect(
      await screen.findByRole("heading", { name: "Alexander Smith" }),
    ).toBeTruthy();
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

  it("previews a picked cover and uploads it only when the form is saved", async () => {
    const fetch = stubFetch(
      viewerRoute,
      profileRoute,
      catalogRoute,
      saveRoute,
      imageRoute("cover", () => okJson({ url: COVER_URL })),
    );
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    expect(screen.queryByAltText("Alex Smith cover picture")).toBeNull();

    pick("Cover picture", pngFile("cover.png"));

    const cover = await screen.findByAltText("Alex Smith cover picture");
    expect(cover.getAttribute("src")).toContain("blob:preview");
    expect(fetch).not.toHaveBeenCalledWith(
      "http://localhost:4000/images/cover",
      expect.anything(),
    );

    save();

    await screen.findByRole("heading", { name: "Profile page" });
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:4000/images/cover",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "image/png" },
      }),
    );
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:4000/me/profile",
      expect.objectContaining({
        body: expect.stringContaining(`"coverPictureUrl":"${COVER_URL}"`),
      }),
    );
  });

  it("clears the profile picture on save without uploading anything", async () => {
    const fetch = stubProfileFetch();
    openEditProfile();

    expect(
      await screen.findByAltText("Alex Smith profile picture"),
    ).toHaveProperty("tagName", "IMG");
    fireEvent.click(
      screen.getByRole("button", { name: "Remove profile picture" }),
    );

    expect(
      screen.getByLabelText("Alex Smith profile picture").textContent,
    ).toBe("AS");
    expect(
      screen.queryByRole("button", { name: "Remove profile picture" }),
    ).toBeNull();

    save();

    await screen.findByRole("heading", { name: "Profile page" });
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:4000/me/profile",
      expect.objectContaining({
        body: expect.stringContaining(`"profilePictureUrl":null`),
      }),
    );
  });

  it("rejects an unsupported file before it reaches the form", async () => {
    stubProfileFetch();
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    pick("Cover picture", pngFile("team.gif", "image/gif"));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Pick a JPEG, PNG or WebP image.",
    );
    expect(screen.queryByAltText("Alex Smith cover picture")).toBeNull();
  });

  it("keeps you on the form when the upload is refused while saving", async () => {
    stubFetch(
      viewerRoute,
      profileRoute,
      catalogRoute,
      saveRoute,
      imageRoute("avatar", () =>
        errJson(413, { error: "Image must be smaller than 5MB" }),
      ),
    );
    openEditProfile();

    expect(await screen.findByDisplayValue("Alex")).toBeTruthy();
    pick("Profile picture", pngFile());
    save();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Image must be smaller than 5MB",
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
