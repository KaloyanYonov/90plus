// @vitest-environment jsdom
import "../../test/dialogStub";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import ProfileActivity from "./ProfileActivity";
import ComposerProvider from "../../context/ComposerProvider";
import ViewerProvider from "../../context/ViewerProvider";
import { useComposer } from "../../hooks/useComposer";
import {
  buildPost,
  errJson,
  postAuthor,
  route,
  sessionRoutes,
  stubFetch,
  userFeedRoute,
  viewer,
} from "../../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const ivan = { ...postAuthor, id: 9, username: "ivan", firstName: "Ivan" };

function openActivity(userId: number, username: string) {
  render(
    <MemoryRouter>
      <ViewerProvider>
        <ComposerProvider>
          <PublishButton />
          <ProfileActivity
            userId={userId}
            username={username}
            isOwnProfile={userId === viewer.id}
          />
        </ComposerProvider>
      </ViewerProvider>
    </MemoryRouter>,
  );
}

function PublishButton() {
  const { publish } = useComposer();
  return (
    <button
      type="button"
      onClick={() => publish(buildPost({ id: 50, content: "Fresh take" }))}
    >
      Publish from composer
    </button>
  );
}

function tab(name: string) {
  return screen.getByRole("tab", { name });
}

it("shows the user's posts first and switches to the posts they liked", async () => {
  const fetch = stubFetch(
    ...sessionRoutes,
    userFeedRoute({
      "9/posts": [buildPost({ id: 1, content: "My take", author: ivan })],
      "9/likes": [buildPost({ id: 2, content: "Great goal" })],
    }),
  );
  openActivity(9, "ivan");

  expect(await screen.findByText("My take")).toBeTruthy();
  expect(tab("Posts").getAttribute("aria-selected")).toBe("true");
  expect(tab("Likes").getAttribute("aria-selected")).toBe("false");

  fireEvent.click(tab("Likes"));

  expect(await screen.findByText("Great goal")).toBeTruthy();
  expect(screen.queryByText("My take")).toBeNull();
  expect(tab("Likes").getAttribute("aria-selected")).toBe("true");
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/users/9/likes", {
    credentials: "include",
  });
});

it.each([
  [9, "ivan", "Posts", "@ivan hasn't posted yet."],
  [9, "ivan", "Likes", "@ivan hasn't liked any posts yet."],
  [viewer.id, viewer.username, "Posts", "You haven't posted yet."],
  [viewer.id, viewer.username, "Likes", "You haven't liked any posts yet."],
])(
  "shows the empty state for user %s on the %s tab",
  async (userId, username, tabName, message) => {
    stubFetch(...sessionRoutes, userFeedRoute());
    openActivity(userId, username);
    await screen.findByText(/posted yet\.$/);

    fireEvent.click(tab(tabName));

    expect(await screen.findByText(message)).toBeTruthy();
  },
);

it("loads more posts with the next cursor", async () => {
  const fetch = stubFetch(
    ...sessionRoutes,
    userFeedRoute({
      "9/likes": {
        posts: [buildPost({ id: 3, content: "Newest like" })],
        nextCursor: "1760436000000_3",
      },
      "9/likes:1760436000000_3": [buildPost({ id: 1, content: "Older like" })],
    }),
  );
  openActivity(9, "ivan");
  await screen.findByText("@ivan hasn't posted yet.");
  fireEvent.click(tab("Likes"));

  fireEvent.click(
    await screen.findByRole("button", { name: "Load more posts" }),
  );

  expect(await screen.findByText("Older like")).toBeTruthy();
  expect(screen.getByText("Newest like")).toBeTruthy();
  expect(screen.getByText("You are all caught up.")).toBeTruthy();
  expect(fetch).toHaveBeenLastCalledWith(
    "http://localhost:4000/users/9/likes?cursor=1760436000000_3",
    { credentials: "include" },
  );
});

it("shows an error when the posts cannot be loaded and retries", async () => {
  let fail = true;
  stubFetch(
    ...sessionRoutes,
    route("/users/9/posts", () => {
      if (fail) return errJson(500);
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          posts: [buildPost({ id: 1, content: "Back online", author: ivan })],
          nextCursor: null,
        }),
      });
    }),
  );
  openActivity(9, "ivan");

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not load the feed. Please try again.",
  );

  fail = false;
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));

  expect(await screen.findByText("Back online")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("adds a post published from the composer to your own Posts tab only", async () => {
  stubFetch(
    ...sessionRoutes,
    userFeedRoute({
      [`${viewer.id}/posts`]: [buildPost({ id: 1, content: "Earlier take" })],
    }),
  );
  openActivity(viewer.id, viewer.username);
  await screen.findByText("Earlier take");

  fireEvent.click(
    screen.getByRole("button", { name: "Publish from composer" }),
  );

  const articles = screen.getAllByRole("article");
  expect(articles).toHaveLength(2);
  expect(within(articles[0]!).getByText("Fresh take")).toBeTruthy();
  expect(within(articles[1]!).getByText("Earlier take")).toBeTruthy();

  fireEvent.click(tab("Likes"));
  await screen.findByText("You haven't liked any posts yet.");
  fireEvent.click(
    screen.getByRole("button", { name: "Publish from composer" }),
  );

  expect(screen.queryByText("Fresh take")).toBeNull();
});

it("does not add composer posts to someone else's profile", async () => {
  stubFetch(...sessionRoutes, userFeedRoute());
  openActivity(9, "ivan");
  await screen.findByText("@ivan hasn't posted yet.");

  fireEvent.click(
    screen.getByRole("button", { name: "Publish from composer" }),
  );

  expect(screen.queryByText("Fresh take")).toBeNull();
  expect(screen.getByText("@ivan hasn't posted yet.")).toBeTruthy();
});
