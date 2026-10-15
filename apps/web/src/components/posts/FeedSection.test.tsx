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
import { MemoryRouter } from "react-router";
import FeedSection from "./FeedSection";
import TeamsProvider from "../../context/TeamsProvider";
import {
  arsenal,
  buildPost,
  catalogRoute,
  errJson,
  feedRoute,
  okJson,
  postAuthor,
  route,
  stubFetch,
} from "../../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function openFeed() {
  render(
    <MemoryRouter>
      <TeamsProvider>
        <FeedSection />
      </TeamsProvider>
    </MemoryRouter>,
  );
}

function stubIntersectionObserver() {
  const callbacks: IntersectionObserverCallback[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        callbacks.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  return callbacks;
}

it("shows the team feed first and renders each post with its tagged teams", async () => {
  stubFetch(
    catalogRoute,
    feedRoute({
      team: [
        buildPost({
          id: 1,
          content: "What a comeback",
          teams: [arsenal],
          author: { ...postAuthor, favoriteTeam: arsenal },
        }),
      ],
    }),
  );
  openFeed();

  const post = await screen.findByRole("article");
  expect(within(post).getByText("What a comeback")).toBeTruthy();
  expect(within(post).getByText("Alex Smith")).toBeTruthy();
  expect(within(post).getByText("@kalo")).toBeTruthy();
  expect(within(post).getByAltText("Arsenal FC crest")).toBeTruthy();
  expect(
    within(post).getByRole("link", { name: "Alex Smith" }).getAttribute("href"),
  ).toBe("/profile/7");
  expect(
    within(within(post).getByRole("list", { name: "Tagged teams" })).getByText(
      "Arsenal",
    ),
  ).toBeTruthy();
  expect(screen.getByText("You are all caught up.")).toBeTruthy();
});

it("switches between the team and global feeds", async () => {
  const fetch = stubFetch(
    catalogRoute,
    feedRoute({
      team: [buildPost({ id: 1, content: "Team post" })],
      global: [buildPost({ id: 2, content: "Global post" })],
    }),
  );
  openFeed();
  expect(await screen.findByText("Team post")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Everyone" }));

  expect(await screen.findByText("Global post")).toBeTruthy();
  expect(screen.queryByText("Team post")).toBeNull();
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/feed/global", {
    credentials: "include",
  });
});

it("shows an empty state when there are no posts yet", async () => {
  stubFetch(catalogRoute, feedRoute());
  openFeed();

  expect(
    await screen.findByText(
      "No posts about your team yet. Be the first to post.",
    ),
  ).toBeTruthy();
  expect(screen.queryByRole("list", { name: "Posts" })).toBeNull();
});

it("opens the composer in a modal and closes it again", async () => {
  stubFetch(catalogRoute, feedRoute());
  openFeed();
  await screen.findByRole("button", { name: "New post" });
  expect(screen.queryByRole("dialog")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "New post" }));
  expect(
    within(screen.getByRole("dialog")).getByRole("form", {
      name: "Create post",
    }),
  ).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("publishes a post with its tagged teams, closes the modal and puts it on top", async () => {
  const published = buildPost({
    id: 99,
    content: "Signed, sealed, delivered",
    teams: [arsenal],
  });
  const fetch = stubFetch(
    catalogRoute,
    route("/posts", () => okJson({ post: published })),
    feedRoute({ team: [buildPost({ id: 1, content: "Older post" })] }),
  );
  openFeed();
  await screen.findByText("Older post");

  fireEvent.click(screen.getByRole("button", { name: "New post" }));
  fireEvent.change(screen.getByLabelText("What's happening?"), {
    target: { value: "  Signed, sealed, delivered  " },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Tag teams" }), {
    target: { value: "Arsenal" },
  });
  fireEvent.click(await screen.findByRole("option", { name: /Arsenal FC/ }));
  fireEvent.click(screen.getByRole("button", { name: "Post" }));

  expect(await screen.findByText("Signed, sealed, delivered")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/posts",
    expect.objectContaining({
      method: "POST",
      credentials: "include",
      body: JSON.stringify({
        content: "Signed, sealed, delivered",
        teamIds: [arsenal.id],
      }),
    }),
  );
  const posts = within(
    screen.getByRole("list", { name: "Posts" }),
  ).getAllByRole("article");
  expect(posts.map((post) => post.textContent?.includes("Older post"))).toEqual(
    [false, true],
  );
});

it("keeps the modal open with the draft when publishing fails", async () => {
  stubFetch(
    catalogRoute,
    route("/posts", () =>
      errJson(400, { error: "One or more tagged teams were not found" }),
    ),
    feedRoute(),
  );
  openFeed();
  fireEvent.click(await screen.findByRole("button", { name: "New post" }));

  fireEvent.change(screen.getByLabelText("What's happening?"), {
    target: { value: "Hello" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Post" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "One or more tagged teams were not found",
  );
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(
    (screen.getByLabelText("What's happening?") as HTMLTextAreaElement).value,
  ).toBe("Hello");
});

it("appends the next page when the sentinel scrolls into view", async () => {
  const observers = stubIntersectionObserver();
  stubFetch(
    catalogRoute,
    feedRoute({
      team: {
        posts: [buildPost({ id: 2, content: "Newest" })],
        nextCursor: "1760400000000_2",
      },
      "team:1760400000000_2": [buildPost({ id: 1, content: "Older" })],
    }),
  );
  openFeed();
  await screen.findByText("Newest");

  await act(async () => {
    observers.at(-1)!(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
  });

  expect(
    within(screen.getByRole("list", { name: "Posts" }))
      .getAllByRole("article")
      .map((post) => post.textContent?.includes("Newest")),
  ).toEqual([true, false]);
  expect(screen.queryByRole("button", { name: "Load more posts" })).toBeNull();
});

it("offers a retry when the feed cannot be loaded", async () => {
  let attempts = 0;
  const flakyFeed = route("/feed/team", () => {
    attempts += 1;
    return attempts === 1
      ? errJson(500)
      : okJson({
          posts: [buildPost({ id: 1, content: "Back online" })],
          nextCursor: null,
        });
  });
  stubFetch(catalogRoute, flakyFeed);
  openFeed();

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not load the feed. Please try again.",
  );
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));

  expect(await screen.findByText("Back online")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});
