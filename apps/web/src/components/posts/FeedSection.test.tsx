// @vitest-environment jsdom
import "../../test/dialogStub";
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import FeedSection from "./FeedSection";
import ComposerProvider from "../../context/ComposerProvider";
import TeamsProvider from "../../context/TeamsProvider";
import ViewerProvider from "../../context/ViewerProvider";
import { useComposer } from "../../hooks/useComposer";
import {
  arsenal,
  buildPost,
  catalogRoute,
  errJson,
  feedRoute,
  imageFile,
  okJson,
  postAuthor,
  route,
  sessionRoutes,
  stubFetch,
  stubObjectUrls,
} from "../../test/fixtures";

stubObjectUrls();

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function openFeed() {
  render(
    <MemoryRouter>
      <TeamsProvider>
        <ViewerProvider>
          <ComposerProvider>
            <NavComposerButton />
            <FeedSection />
          </ComposerProvider>
        </ViewerProvider>
      </TeamsProvider>
    </MemoryRouter>,
  );
}

function composer() {
  return within(screen.getByRole("region", { name: "Create post" }));
}

function NavComposerButton() {
  const { open } = useComposer();
  return (
    <button type="button" onClick={open}>
      New post
    </button>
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
    ...sessionRoutes,
    catalogRoute,
    feedRoute({
      team: [
        buildPost({
          id: 1,
          content: "What a comeback",
          teams: [arsenal],
          author: {
            ...postAuthor,
            favoriteTeam: arsenal,
            featuredBadge: {
              id: "mikel-arteta",
              name: "Mikel Arteta",
              icon: "target",
              image: "/badges/arteta.webp",
            },
          },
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
    within(post).getByAltText("Mikel Arteta badge").getAttribute("src"),
  ).toBe("/badges/arteta.webp");
  expect(within(post).queryByText("Mikel Arteta")).toBeNull();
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

it("switches between the team, global and following feeds", async () => {
  const fetch = stubFetch(
    ...sessionRoutes,
    catalogRoute,
    feedRoute({
      team: [buildPost({ id: 1, content: "Team post" })],
      global: [buildPost({ id: 2, content: "Global post" })],
      following: [buildPost({ id: 3, content: "Followed author post" })],
    }),
  );
  openFeed();
  expect(await screen.findByText("Team post")).toBeTruthy();

  fireEvent.click(screen.getByRole("tab", { name: "Everyone" }));

  expect(await screen.findByText("Global post")).toBeTruthy();
  expect(screen.queryByText("Team post")).toBeNull();
  expect(
    screen.getByRole("tab", { name: "Everyone" }).getAttribute("aria-selected"),
  ).toBe("true");
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/feed/global", {
    credentials: "include",
  });
  fireEvent.click(screen.getByRole("tab", { name: "Following" }));
  expect(await screen.findByText("Followed author post")).toBeTruthy();
  expect(screen.queryByText("Global post")).toBeNull();
  expect(
    screen
      .getByRole("tab", { name: "Following" })
      .getAttribute("aria-selected"),
  ).toBe("true");
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/feed/following", {
    credentials: "include",
  });
  fireEvent.click(screen.getByRole("tab", { name: "My team" }));
  expect(await screen.findByText("Team post")).toBeTruthy();
  expect(screen.queryByText("Followed author post")).toBeNull();
});

it.each(["inline", "navbar"])(
  "keeps your own published post out of Following (%s composer)",
  async (source) => {
    stubFetch(
      ...sessionRoutes,
      catalogRoute,
      feedRoute(),
      route("/posts", () =>
        okJson({ post: buildPost({ id: 99, content: "My own post" }) }),
      ),
    );
    openFeed();
    fireEvent.click(screen.getByRole("tab", { name: "Following" }));
    const empty =
      "No posts yet from people you follow. Find people to follow in Search.";
    await screen.findByText(empty);
    if (source === "navbar")
      fireEvent.click(screen.getByRole("button", { name: "New post" }));
    const form =
      source === "navbar" ? within(screen.getByRole("dialog")) : composer();
    fireEvent.change(form.getByLabelText("What's on your mind?"), {
      target: { value: "My own post" },
    });
    fireEvent.click(form.getByRole("button", { name: "Post" }));
    await waitFor(() => {
      if (source === "navbar") expect(screen.queryByRole("dialog")).toBeNull();
      else
        expect(
          (form.getByLabelText("What's on your mind?") as HTMLTextAreaElement)
            .value,
        ).toBe("");
    });
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.getByText(empty)).toBeTruthy();
  },
);

it("shows an empty state when there are no posts yet", async () => {
  stubFetch(...sessionRoutes, catalogRoute, feedRoute());
  openFeed();

  expect(
    await screen.findByText(
      "No posts about your team yet. Be the first to post.",
    ),
  ).toBeTruthy();
  expect(screen.queryByRole("list", { name: "Posts" })).toBeNull();
});

it("shows the inline composer expanded with its toolbar", async () => {
  stubFetch(...sessionRoutes, catalogRoute, feedRoute());
  openFeed();
  await screen.findByRole("region", { name: "Create post" });

  expect(composer().getByLabelText("What's on your mind?")).toBeTruthy();
  expect(composer().getByRole("button", { name: "Post" })).toBeTruthy();
  expect(
    composer()
      .getByTitle("Add images")
      .parentElement?.contains(composer().getByText("0/500")),
  ).toBe(true);
  expect(
    composer()
      .getByTitle("Add images")
      .parentElement?.contains(
        composer().getByRole("button", { name: "Post" }),
      ),
  ).toBe(true);
});

it("reveals the team search from the tag teams icon", async () => {
  stubFetch(...sessionRoutes, catalogRoute, feedRoute());
  openFeed();
  await screen.findByRole("region", { name: "Create post" });

  const toggle = composer().getByRole("button", { name: "Tag teams" });
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(composer().queryByRole("combobox", { name: "Tag teams" })).toBeNull();

  fireEvent.click(toggle);

  expect(toggle.getAttribute("aria-pressed")).toBe("true");
  expect(composer().getByRole("combobox", { name: "Tag teams" })).toBeTruthy();
  expect(
    composer()
      .getByRole("combobox", { name: "Tag teams" })
      .compareDocumentPosition(composer().getByLabelText("Images")) &
      Node.DOCUMENT_POSITION_PRECEDING,
  ).toBeTruthy();

  fireEvent.click(toggle);

  expect(composer().queryByRole("combobox", { name: "Tag teams" })).toBeNull();
});

it("shows the viewer's avatar in the inline composer", async () => {
  stubFetch(...sessionRoutes, catalogRoute, feedRoute());
  openFeed();

  const avatar = await composer().findByAltText("Alex Smith profile picture");
  expect(avatar.getAttribute("src")).toBe("https://example.com/alex.png");
});

it("publishes a post with its tagged teams from the inline composer and puts it on top", async () => {
  const published = buildPost({
    id: 99,
    content: "Signed, sealed, delivered",
    teams: [arsenal],
  });
  const fetch = stubFetch(
    ...sessionRoutes,
    catalogRoute,
    route("/posts", () => okJson({ post: published })),
    feedRoute({ team: [buildPost({ id: 1, content: "Older post" })] }),
  );
  openFeed();
  await screen.findByText("Older post");

  fireEvent.change(composer().getByLabelText("What's on your mind?"), {
    target: { value: "  Signed, sealed, delivered  " },
  });
  fireEvent.click(composer().getByRole("button", { name: "Tag teams" }));
  fireEvent.change(composer().getByRole("combobox", { name: "Tag teams" }), {
    target: { value: "Arsenal" },
  });
  fireEvent.click(await screen.findByRole("option", { name: /Arsenal FC/ }));
  fireEvent.click(composer().getByRole("button", { name: "Post" }));

  expect(await screen.findByText("Signed, sealed, delivered")).toBeTruthy();
  expect(
    (composer().getByLabelText("What's on your mind?") as HTMLTextAreaElement)
      .value,
  ).toBe("");
  expect(composer().queryByRole("combobox", { name: "Tag teams" })).toBeNull();
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/posts",
    expect.objectContaining({
      method: "POST",
      credentials: "include",
      body: JSON.stringify({
        content: "Signed, sealed, delivered",
        teamIds: [arsenal.id],
        images: [],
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

it("keeps the inline draft when publishing fails", async () => {
  stubFetch(
    ...sessionRoutes,
    catalogRoute,
    route("/posts", () =>
      errJson(400, { error: "One or more tagged teams were not found" }),
    ),
    feedRoute(),
  );
  openFeed();
  await screen.findByRole("region", { name: "Create post" });

  fireEvent.change(composer().getByLabelText("What's on your mind?"), {
    target: { value: "Hello" },
  });
  fireEvent.click(composer().getByRole("button", { name: "Post" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "One or more tagged teams were not found",
  );
  expect(composer().getByRole("button", { name: "Post" })).toBeTruthy();
  expect(
    (composer().getByLabelText("What's on your mind?") as HTMLTextAreaElement)
      .value,
  ).toBe("Hello");
});

it("adds a post published from the navbar composer to the feed", async () => {
  const published = buildPost({ id: 99, content: "Sent from the navbar" });
  stubFetch(
    ...sessionRoutes,
    catalogRoute,
    route("/posts", () => okJson({ post: published })),
    feedRoute({ team: [buildPost({ id: 1, content: "Older post" })] }),
  );
  render(
    <MemoryRouter>
      <TeamsProvider>
        <ViewerProvider>
          <ComposerProvider>
            <NavComposerButton />
            <FeedSection />
          </ComposerProvider>
        </ViewerProvider>
      </TeamsProvider>
    </MemoryRouter>,
  );
  await screen.findByText("Older post");

  fireEvent.click(screen.getByRole("button", { name: "New post" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByTitle("Add images").parentElement).toBe(
    dialog.getByText("0/500").parentElement,
  );
  fireEvent.click(dialog.getByRole("button", { name: "Tag teams" }));
  expect(
    dialog
      .getByRole("combobox", { name: "Tag teams" })
      .compareDocumentPosition(dialog.getByLabelText("Images")) &
      Node.DOCUMENT_POSITION_PRECEDING,
  ).toBeTruthy();
  fireEvent.change(dialog.getByLabelText("What's on your mind?"), {
    target: { value: "Sent from the navbar" },
  });
  expect(dialog.getByText("20/500")).toBeTruthy();
  fireEvent.click(dialog.getByRole("button", { name: "Post" }));

  expect(await screen.findByText("Sent from the navbar")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  const posts = within(
    screen.getByRole("list", { name: "Posts" }),
  ).getAllByRole("article");
  expect(posts.map((post) => post.textContent?.includes("Older post"))).toEqual(
    [false, true],
  );
});

it("appends the next page when the sentinel scrolls into view", async () => {
  const observers = stubIntersectionObserver();
  stubFetch(
    ...sessionRoutes,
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
  await waitFor(() => expect(observers.length).toBeGreaterThan(0));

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

it("likes a post and settles on the count the server returns", async () => {
  const fetch = stubFetch(
    ...sessionRoutes,
    catalogRoute,
    feedRoute({ team: [buildPost({ id: 1, content: "Team post" })] }),
    route("/posts/1/reactions", () =>
      okJson({
        reactions: { counts: { like: 5, dislike: 0 }, viewerReaction: "like" },
      }),
    ),
  );
  openFeed();
  const post = within(await screen.findByRole("article"));

  fireEvent.click(post.getByRole("button", { name: "Like" }));

  await waitFor(() =>
    expect(
      post.getByRole("button", { name: "Show who liked this" }).textContent,
    ).toBe("5"),
  );
  expect(post.getByRole("button", { name: "Remove like" })).toBeTruthy();
  expect(
    post.getByRole("button", { name: "Show who disliked this" }).textContent,
  ).toBe("0");
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/posts/1/reactions",
    expect.objectContaining({
      method: "PUT",
      credentials: "include",
      body: JSON.stringify({ type: "like" }),
    }),
  );
});

it("puts a failed like back the way it was", async () => {
  stubFetch(
    ...sessionRoutes,
    catalogRoute,
    feedRoute({
      team: [
        buildPost({
          id: 1,
          content: "Team post",
          reactions: {
            counts: { like: 4, dislike: 0 },
            viewerReaction: null,
          },
        }),
      ],
    }),
    route("/posts/1/reactions", () => errJson(500)),
  );
  openFeed();
  const post = within(await screen.findByRole("article"));

  fireEvent.click(post.getByRole("button", { name: "Like" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not save your reaction",
  );
  expect(post.getByRole("button", { name: "Like" })).toBeTruthy();
  expect(
    post.getByRole("button", { name: "Show who liked this" }).textContent,
  ).toBe("4");
});

it("opens the people who liked a post from its count", async () => {
  const fetch = stubFetch(
    ...sessionRoutes,
    catalogRoute,
    feedRoute({
      team: [
        buildPost({
          id: 1,
          content: "Team post",
          reactions: { counts: { like: 2, dislike: 0 }, viewerReaction: null },
        }),
      ],
    }),
    route("/posts/1/reactions", () =>
      okJson({
        users: [
          { ...postAuthor, id: 7, username: "kalo" },
          {
            ...postAuthor,
            id: 8,
            username: "sam",
            firstName: "Sam",
            lastName: "Jones",
          },
        ],
        nextCursor: null,
      }),
    ),
  );
  openFeed();
  const post = within(await screen.findByRole("article"));

  fireEvent.click(post.getByRole("button", { name: "Show who liked this" }));

  const list = within(await screen.findByRole("list", { name: "Liked by" }));
  expect(list.getAllByRole("listitem")).toHaveLength(2);
  expect(
    list.getByRole("link", { name: "Sam Jones" }).getAttribute("href"),
  ).toBe("/profile/8");
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/posts/1/reactions?type=like",
    { credentials: "include" },
  );

  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("list", { name: "Liked by" })).toBeNull();
});

it("says so when a reaction list comes back empty", async () => {
  stubFetch(
    ...sessionRoutes,
    catalogRoute,
    feedRoute({
      team: [
        buildPost({
          id: 1,
          content: "Team post",
          reactions: { counts: { like: 1, dislike: 0 }, viewerReaction: null },
        }),
      ],
    }),
    route("/posts/1/reactions", () => okJson({ users: [], nextCursor: null })),
  );
  openFeed();
  const post = within(await screen.findByRole("article"));

  fireEvent.click(post.getByRole("button", { name: "Show who liked this" }));

  expect(await screen.findByText("Nobody has liked this yet.")).toBeTruthy();
});

it("leaves a zero count unclickable", async () => {
  stubFetch(
    ...sessionRoutes,
    catalogRoute,
    feedRoute({ team: [buildPost({ id: 1, content: "Team post" })] }),
  );
  openFeed();
  const post = within(await screen.findByRole("article"));

  expect(
    post
      .getByRole("button", { name: "Show who liked this" })
      .hasAttribute("disabled"),
  ).toBe(true);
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

it("publishes an image-only post and uploads the attachment first", async () => {
  const published = buildPost({
    id: 99,
    content: "",
    images: ["https://res.cloudinary.com/demo/image/upload/one"],
  });
  const fetch = stubFetch(
    ...sessionRoutes,
    catalogRoute,
    route("/images/attachment", () =>
      okJson({ url: "https://res.cloudinary.com/demo/one", publicId: "one" }),
    ),
    route("/posts", () => okJson({ post: published })),
    feedRoute({ team: [] }),
  );
  openFeed();
  await screen.findByLabelText("What's on your mind?");

  expect(composer().getByRole("button", { name: "Post" })).toHaveProperty(
    "disabled",
    true,
  );

  fireEvent.change(composer().getByLabelText("Images"), {
    target: { files: [imageFile()] },
  });
  expect(composer().getByAltText("pitch.png")).toBeTruthy();

  fireEvent.click(composer().getByRole("button", { name: "Post" }));

  await waitFor(() =>
    expect(
      within(screen.getByRole("list", { name: "Posts" })).getAllByRole("img", {
        name: /Images by/,
      }),
    ).toHaveLength(1),
  );
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/images/attachment",
    expect.objectContaining({ method: "POST" }),
  );
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/posts",
    expect.objectContaining({
      body: JSON.stringify({
        content: "",
        teamIds: [],
        images: ["https://res.cloudinary.com/demo/one"],
      }),
    }),
  );

  fireEvent.click(screen.getByRole("button", { name: "View image 1 of 1" }));
  const preview = within(
    screen.getByRole("dialog", { name: /Images by Alex Smith/ }),
  );
  expect(preview.getByRole("heading").className).toBe("sr-only");
  expect(
    preview.getByRole("button", { name: "Close image preview" }),
  ).toBeTruthy();
  fireEvent.click(preview.getByRole("button", { name: "Close image preview" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

function card(text: string) {
  return within(screen.getByText(text).closest("article")!);
}

it("edits your own post from its menu and marks it as edited", async () => {
  const original = buildPost({ id: 1, content: "Old take", teams: [arsenal] });
  const fetch = stubFetch(
    ...sessionRoutes,
    catalogRoute,
    (url, init) =>
      init?.method === "PATCH" && url.pathname === "/posts/1"
        ? okJson({
            post: {
              ...original,
              content: "New take",
              teams: [],
              editedAt: "2026-10-15T10:00:00.000Z",
            },
          })
        : null,
    feedRoute({ team: [original] }),
  );
  openFeed();
  await screen.findByText("Old take");

  fireEvent.click(await screen.findByRole("button", { name: "Post options" }));
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  const dialog = within(
    await screen.findByRole("dialog", { name: "Edit post" }),
  );
  const content = dialog.getByLabelText(
    "What's on your mind?",
  ) as HTMLTextAreaElement;
  expect(content.value).toBe("Old take");
  expect(dialog.queryByLabelText("Images")).toBeNull();

  fireEvent.change(content, { target: { value: "  New take  " } });
  fireEvent.click(dialog.getByRole("button", { name: "Remove Arsenal FC" }));
  fireEvent.click(dialog.getByRole("button", { name: "Save" }));

  expect(await screen.findByText("New take")).toBeTruthy();
  expect(card("New take").getByText(/Edited/)).toBeTruthy();
  expect(screen.queryByRole("dialog", { name: "Edit post" })).toBeNull();
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/posts/1",
    expect.objectContaining({
      method: "PATCH",
      body: JSON.stringify({ content: "New take", teamIds: [] }),
    }),
  );
});

it("deletes your own post after confirming and keeps it when that fails", async () => {
  let attempts = 0;
  stubFetch(
    ...sessionRoutes,
    (url, init) => {
      if (init?.method !== "DELETE" || url.pathname !== "/posts/1") return null;
      attempts += 1;
      return attempts === 1
        ? errJson(502, { error: "Could not remove the images." })
        : okJson({ deleted: 1 });
    },
    feedRoute({
      team: [
        buildPost({ id: 1, content: "Regret this" }),
        buildPost({ id: 2, content: "Keep this" }),
      ],
    }),
  );
  openFeed();
  await screen.findByText("Regret this");

  fireEvent.click(
    await card("Regret this").findByRole("button", { name: "Post options" }),
  );
  fireEvent.click(card("Regret this").getByRole("button", { name: "Delete" }));
  const dialog = within(
    await screen.findByRole("dialog", { name: "Delete post" }),
  );

  fireEvent.click(dialog.getByRole("button", { name: "Delete" }));
  expect((await dialog.findByRole("alert")).textContent).toBe(
    "Could not remove the images.",
  );
  expect(screen.getByText("Regret this")).toBeTruthy();

  fireEvent.click(dialog.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(screen.queryByText("Regret this")).toBeNull());
  expect(screen.getByText("Keep this")).toBeTruthy();
  expect(screen.queryByRole("dialog", { name: "Delete post" })).toBeNull();
});

it("only offers the post menu on the viewer's own posts", async () => {
  stubFetch(
    ...sessionRoutes,
    feedRoute({
      team: [
        buildPost({ id: 1, content: "Mine" }),
        buildPost({
          id: 2,
          content: "Theirs",
          author: { ...postAuthor, id: 8, username: "sam" },
        }),
      ],
    }),
  );
  openFeed();
  await screen.findByText("Mine");

  expect(
    await card("Mine").findByRole("button", { name: "Post options" }),
  ).toBeTruthy();
  expect(
    card("Theirs").queryByRole("button", { name: "Post options" }),
  ).toBeNull();
});
