// @vitest-environment jsdom
import "../test/dialogStub";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import ProfilePage from "./ProfilePage";
import ComposerProvider from "../context/ComposerProvider";
import { buildUserResult, errJson, okJson, toUrl } from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const VIEWER_ID = 7;

function profileCount(text: string) {
  return screen.getByRole("button", { name: text });
}

const arsenal = {
  id: 10,
  name: "Arsenal FC",
  shortName: "Arsenal",
  tla: "ARS",
  crestUrl: "https://example.com/arsenal.png",
};

type FetchedProfile = Record<string, unknown> | null;

function isActivityFeed(input: RequestInfo | URL) {
  return /\/users\/\d+\/(posts|likes)$/.test(toUrl(input).pathname);
}

const emptyActivity = { posts: [], nextCursor: null };

function stubFetch(profile: FetchedProfile) {
  const fetch = vi.fn<(input: RequestInfo | URL) => ReturnType<typeof okJson>>(
    (input) => {
      if (isActivityFeed(input)) return okJson(emptyActivity);
      if (toUrl(input).pathname.endsWith("/me")) {
        return okJson({
          user: {
            id: VIEWER_ID,
            email: "viewer@example.com",
            username: "kalo",
          },
        });
      }
      if (profile === null) {
        return errJson(404, { error: "User not found" });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          user: {
            followerCount: 0,
            followingCount: 0,
            isFollowing: false,
            kalos: 0,
            featuredBadge: null,
            ...profile,
          },
        }),
      });
    },
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function activityLoaded() {
  return screen.findByText(/posted yet\.$/);
}

function openProfile(id: string | number) {
  render(
    <MemoryRouter initialEntries={[`/profile/${id}`]}>
      <Link to="/profile/10">Next profile</Link>
      <ComposerProvider>
        <Routes>
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
        </Routes>
      </ComposerProvider>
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
      kalos: 27,
      featuredBadge: {
        id: "mikel-arteta",
        name: "Mikel Arteta",
        icon: "target",
        image: "/badges/arteta.webp",
      },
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
    expect(screen.queryByRole("button", { name: "Follow" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Unfollow" })).toBeNull();
    expect(profileCount("0 followers")).toBeTruthy();
    expect(profileCount("0 following")).toBeTruthy();
    expect(screen.getByText("27 Kalos")).toBeTruthy();
    expect(screen.getByTitle("Mikel Arteta badge").textContent).toBe(
      "Mikel Arteta",
    );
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
      kalos: null,
    });
    openProfile(9);

    expect(
      await screen.findByRole("heading", { name: "No Name #9" }),
    ).toBeTruthy();
    expect(screen.getByText("@ivan")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit profile" })).toBeNull();
    expect(screen.queryByAltText(/cover picture/)).toBeNull();
    expect(screen.getByText("Favourite team:")).toBeTruthy();
    expect(screen.getByText("Neutral")).toBeTruthy();
    expect(screen.getByText("This user doesn't have a bio yet.")).toBeTruthy();
    expect(screen.queryByText(/Kalos$/)).toBeNull();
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

  it("follows and unfollows using the server's counts, disabling the action while pending", async () => {
    const fetch = stubFetch({
      id: 9,
      username: "ivan",
      firstName: null,
      lastName: null,
      followerCount: 2,
      followingCount: 4,
      isFollowing: false,
    });
    openProfile(9);
    const follow = await screen.findByRole("button", { name: "Follow" });
    await activityLoaded();
    expect(follow.getAttribute("title")).toBe("Follow");
    expect(follow.textContent).toBe("");
    expect(follow.classList.contains("size-10")).toBe(true);
    expect(follow.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    const followGlyph = follow.querySelector("svg")?.innerHTML;
    let resolveFollow!: (response: Awaited<ReturnType<typeof okJson>>) => void;
    fetch.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFollow = resolve;
        }),
    );

    fireEvent.click(follow);
    expect(follow.hasAttribute("disabled")).toBe(true);
    expect(profileCount("2 followers")).toBeTruthy();
    fireEvent.click(follow);
    expect(fetch).toHaveBeenCalledTimes(4);
    expect(fetch).toHaveBeenLastCalledWith(
      "http://localhost:4000/users/9/follow",
      { method: "PUT", credentials: "include" },
    );
    await act(async () => {
      resolveFollow(
        await okJson({
          followerCount: 5,
          followingCount: 4,
          isFollowing: true,
        }),
      );
    });
    const unfollow = await screen.findByRole("button", { name: "Unfollow" });
    expect(unfollow.getAttribute("aria-pressed")).toBe("true");
    expect(unfollow.getAttribute("title")).toBe("Unfollow");
    expect(unfollow.classList.contains("size-10")).toBe(true);
    expect(unfollow.querySelector("svg")?.innerHTML).not.toBe(followGlyph);
    expect(profileCount("5 followers")).toBeTruthy();
    expect(profileCount("4 following")).toBeTruthy();

    fetch.mockImplementationOnce(() =>
      okJson({
        followerCount: 4,
        followingCount: 4,
        isFollowing: false,
      }),
    );
    fireEvent.click(unfollow);
    await screen.findByRole("button", { name: "Follow" });
    expect(profileCount("4 followers")).toBeTruthy();
    expect(fetch).toHaveBeenLastCalledWith(
      "http://localhost:4000/users/9/follow",
      { method: "DELETE", credentials: "include" },
    );
  });

  it.each([false, true])(
    "keeps the follow state on failure and allows retry (following: %s)",
    async (isFollowing) => {
      const fetch = stubFetch({
        id: 9,
        username: "ivan",
        firstName: null,
        lastName: null,
        followerCount: 1,
        followingCount: 0,
        isFollowing,
      });
      openProfile(9);
      const name = isFollowing ? "Unfollow" : "Follow";
      const button = await screen.findByRole("button", { name });
      await activityLoaded();
      fetch.mockImplementationOnce(() => errJson(500));
      fireEvent.click(button);
      expect((await screen.findByRole("alert")).textContent).toBe(
        "Could not update your follow. Please try again.",
      );
      expect(profileCount("1 follower")).toBeTruthy();
      expect(
        screen.getByRole("button", { name }).hasAttribute("disabled"),
      ).toBe(false);
      fetch.mockImplementationOnce(() =>
        okJson({
          followerCount: isFollowing ? 0 : 2,
          followingCount: 0,
          isFollowing: !isFollowing,
        }),
      );
      fireEvent.click(button);
      await screen.findByRole("button", {
        name: isFollowing ? "Follow" : "Unfollow",
      });
      await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    },
  );

  it("does not apply a pending follow response to a different profile after navigation", async () => {
    const fetch = stubFetch({
      id: 9,
      username: "ivan",
      firstName: null,
      lastName: null,
    });
    openProfile(9);
    const button = await screen.findByRole("button", { name: "Follow" });
    await activityLoaded();
    let resolveFollow!: (response: Awaited<ReturnType<typeof okJson>>) => void;
    fetch.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFollow = resolve;
        }),
    );
    fireEvent.click(button);

    fetch.mockImplementation((input) =>
      okJson(
        isActivityFeed(input)
          ? emptyActivity
          : {
              user: toUrl(input).pathname.endsWith("/me")
                ? { id: VIEWER_ID }
                : {
                    id: 10,
                    username: "next",
                    firstName: null,
                    lastName: null,
                    followerCount: 0,
                    followingCount: 0,
                    isFollowing: false,
                    kalos: 0,
                    featuredBadge: null,
                  },
            },
      ),
    );
    fireEvent.click(screen.getByRole("link", { name: "Next profile" }));
    await screen.findByText("@next");
    await act(async () => {
      resolveFollow(
        await okJson({
          followerCount: 8,
          followingCount: 3,
          isFollowing: true,
        }),
      );
    });
    expect(
      screen.getByRole("button", { name: "Follow" }).hasAttribute("disabled"),
    ).toBe(false);
    expect(profileCount("0 followers")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Unfollow" })).toBeNull();
  });

  it.each([VIEWER_ID, 9])(
    "opens both people lists on profile %s and links to people's profiles",
    async (id) => {
      const fetch = stubFetch({
        id,
        username: "profile",
        firstName: null,
        lastName: null,
      });
      openProfile(id);
      await screen.findByText("@profile");
      await activityLoaded();
      for (const direction of ["followers", "following"] as const) {
        fetch.mockImplementationOnce(() =>
          okJson({
            users: [
              buildUserResult({ id: 10, firstName: "Sam", lastName: "Jones" }),
            ],
            nextCursor: null,
          }),
        );
        fireEvent.click(
          profileCount(
            direction === "followers" ? "0 followers" : "0 following",
          ),
        );
        const dialog = within(
          await screen.findByRole("dialog", {
            name: direction === "followers" ? "Followers" : "Following",
          }),
        );
        const list = within(await dialog.findByRole("list"));
        expect(
          list.getByRole("link", { name: /Sam Jones/ }).getAttribute("href"),
        ).toBe("/profile/10");
        expect(fetch).toHaveBeenLastCalledWith(
          `http://localhost:4000/users/${id}/${direction}`,
          { credentials: "include" },
        );
        expect(dialog.queryByRole("button", { name: "Load more" })).toBeNull();
        fireEvent.click(dialog.getByRole("button", { name: "Close" }));
        expect(screen.queryByRole("dialog")).toBeNull();
      }
    },
  );

  it("keeps a loaded page when pagination fails and retries the same cursor", async () => {
    const fetch = stubFetch({ id: 9, username: "ivan" });
    openProfile(9);
    await screen.findByText("@ivan");
    await activityLoaded();
    fetch.mockImplementationOnce(() =>
      okJson({
        users: [buildUserResult({ id: 10, username: "sam" })],
        nextCursor: "10",
      }),
    );
    fireEvent.click(profileCount("0 followers"));
    const dialog = within(await screen.findByRole("dialog"));
    const loadMore = await dialog.findByRole("button", { name: "Load more" });
    fetch.mockImplementationOnce(() => errJson(500));
    fireEvent.click(loadMore);
    await dialog.findByRole("alert");
    expect(dialog.getByRole("link", { name: /@sam/ })).toBeTruthy();
    expect(fetch).toHaveBeenLastCalledWith(
      "http://localhost:4000/users/9/followers?cursor=10",
      { credentials: "include" },
    );
    fetch.mockImplementationOnce(() =>
      okJson({
        users: [buildUserResult({ id: 11, username: "alex" })],
        nextCursor: null,
      }),
    );
    fireEvent.click(dialog.getByRole("button", { name: "Retry" }));
    await dialog.findByRole("link", { name: /@alex/ });
    expect(dialog.getAllByRole("listitem")).toHaveLength(2);
    expect(dialog.queryByRole("alert")).toBeNull();
    expect(dialog.queryByRole("button", { name: "Load more" })).toBeNull();
    expect(fetch).toHaveBeenLastCalledWith(
      "http://localhost:4000/users/9/followers?cursor=10",
      { credentials: "include" },
    );
  });

  it.each(["followers", "following"] as const)(
    "retries an initial %s failure and shows the empty state",
    async (direction) => {
      const fetch = stubFetch({ id: 9, username: "ivan" });
      openProfile(9);
      await screen.findByText("@ivan");
      await activityLoaded();
      fetch.mockRejectedValueOnce(new Error("Network unavailable"));
      fireEvent.click(
        profileCount(direction === "followers" ? "0 followers" : "0 following"),
      );
      const dialog = within(await screen.findByRole("dialog"));
      expect((await dialog.findByRole("alert")).textContent).toBe(
        "Could not load this list. Please try again.",
      );
      fetch.mockImplementationOnce(() =>
        okJson({ users: [], nextCursor: null }),
      );
      fireEvent.click(dialog.getByRole("button", { name: "Retry" }));
      expect(
        await dialog.findByText(
          direction === "followers"
            ? "No followers yet."
            : "Not following anyone yet.",
        ),
      ).toBeTruthy();
      expect(dialog.queryByRole("list")).toBeNull();
    },
  );

  it("closes the modal when a person is selected, including a link to the current profile", async () => {
    const fetch = stubFetch({ id: 9, username: "ivan" });
    openProfile(9);
    await screen.findByText("@ivan");
    await activityLoaded();
    fetch.mockImplementationOnce(() =>
      okJson({
        users: [buildUserResult({ id: 9, username: "ivan" })],
        nextCursor: null,
      }),
    );
    fireEvent.click(profileCount("0 following"));
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.click(await dialog.findByRole("link", { name: /@ivan/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ignores a response for a closed list when a different list has been opened", async () => {
    const fetch = stubFetch({ id: 9, username: "ivan" });
    openProfile(9);
    await screen.findByText("@ivan");
    await activityLoaded();
    let resolvePage!: (response: Awaited<ReturnType<typeof okJson>>) => void;
    fetch.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePage = resolve;
        }),
    );
    fireEvent.click(profileCount("0 followers"));
    const followers = within(
      await screen.findByRole("dialog", { name: "Followers" }),
    );
    expect(followers.getByText("Loading...")).toBeTruthy();
    fireEvent.click(followers.getByRole("button", { name: "Close" }));
    fetch.mockImplementationOnce(() => okJson({ users: [], nextCursor: null }));
    fireEvent.click(profileCount("0 following"));
    const following = within(
      await screen.findByRole("dialog", { name: "Following" }),
    );
    await following.findByText("Not following anyone yet.");
    await act(async () => {
      resolvePage(
        await okJson({
          users: [buildUserResult({ id: 10, username: "stale" })],
          nextCursor: null,
        }),
      );
    });
    expect(following.queryByRole("list")).toBeNull();
    expect(following.getByText("Not following anyone yet.")).toBeTruthy();
  });
});
