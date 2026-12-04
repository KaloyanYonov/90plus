// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import NotificationsPage from "./NotificationsPage";
import NotificationsProvider from "../context/NotificationsProvider";
import {
  buildNotification,
  errJson,
  notificationsRoute,
  okJson,
  route,
  stubFetch,
  unreadCountRoute,
} from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const liked = buildNotification({ id: 1 });
const groupComment = buildNotification({
  id: 2,
  type: "comment",
  reaction: null,
  postId: 8,
  groupId: 3,
  commentId: 40,
  preview: "Come on you Gunners",
  isRead: true,
});
const reply = buildNotification({
  id: 3,
  type: "reply",
  reaction: null,
  commentId: 41,
  preview: "Fair point",
});

function openNotifications() {
  render(
    <MemoryRouter initialEntries={["/notifications"]}>
      <NotificationsProvider>
        <Routes>
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/posts/:postId" element={<h1>Post page</h1>} />
          <Route
            path="/groups/:groupId/posts/:postId"
            element={<h1>Group post page</h1>}
          />
        </Routes>
      </NotificationsProvider>
    </MemoryRouter>,
  );
}

function linkHref(name: string) {
  return screen.getByRole("link", { name }).getAttribute("href");
}

it("shows a loading state, then lists notifications that link to their posts", async () => {
  stubFetch(
    unreadCountRoute(2),
    notificationsRoute({ first: [liked, groupComment, reply] }),
  );
  openNotifications();

  expect(screen.getByRole("status").textContent).toContain(
    "Loading notifications...",
  );
  expect(
    await screen.findByRole("link", {
      name: "Jamie Vardy liked your post (unread)",
    }),
  ).toBeTruthy();
  expect(linkHref("Jamie Vardy liked your post (unread)")).toBe("/posts/5");
  expect(linkHref("Jamie Vardy commented on your post")).toBe(
    "/groups/3/posts/8",
  );
  expect(linkHref("Jamie Vardy replied to your comment (unread)")).toBe(
    "/posts/5",
  );
  expect(screen.getByText("Come on you Gunners")).toBeTruthy();
});

it("marks a notification read when it is opened", async () => {
  const fetch = stubFetch(
    unreadCountRoute(1),
    notificationsRoute({ first: [liked] }),
    route("/notifications/1/read", () => okJson({ unreadCount: 0 })),
  );
  openNotifications();

  fireEvent.click(
    await screen.findByRole("link", {
      name: "Jamie Vardy liked your post (unread)",
    }),
  );

  expect(
    await screen.findByRole("heading", { name: "Post page" }),
  ).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/notifications/1/read",
    { method: "POST", credentials: "include" },
  );
});

it("does not mark an already read notification again", async () => {
  const fetch = stubFetch(
    unreadCountRoute(0),
    notificationsRoute({ first: [groupComment] }),
  );
  openNotifications();

  fireEvent.click(
    await screen.findByRole("link", {
      name: "Jamie Vardy commented on your post",
    }),
  );

  expect(
    await screen.findByRole("heading", { name: "Group post page" }),
  ).toBeTruthy();
  expect(fetch.mock.calls.some(([, init]) => init?.method === "POST")).toBe(
    false,
  );
});

it("marks every notification read", async () => {
  const fetch = stubFetch(
    unreadCountRoute(2),
    notificationsRoute({ first: [liked, reply] }),
    route("/notifications/read-all", () => okJson({ unreadCount: 0 })),
  );
  openNotifications();
  await screen.findByRole("link", {
    name: "Jamie Vardy liked your post (unread)",
  });

  fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));

  expect(
    await screen.findByRole("link", { name: "Jamie Vardy liked your post" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Jamie Vardy replied to your comment" }),
  ).toBeTruthy();
  expect(
    (
      screen.getByRole("button", {
        name: "Mark all as read",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/notifications/read-all",
    { method: "POST", credentials: "include" },
  );
});

it("keeps notifications unread when marking them all fails", async () => {
  stubFetch(
    unreadCountRoute(1),
    notificationsRoute({ first: [liked] }),
    route("/notifications/read-all", () => errJson(500)),
  );
  openNotifications();
  await screen.findByRole("link", {
    name: "Jamie Vardy liked your post (unread)",
  });

  fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not mark your notifications as read. Please try again.",
  );
  expect(
    screen.getByRole("link", { name: "Jamie Vardy liked your post (unread)" }),
  ).toBeTruthy();
});

it("shows an empty state with nothing to mark read", async () => {
  stubFetch(unreadCountRoute(0), notificationsRoute());
  openNotifications();

  expect(await screen.findByText(/No notifications yet/)).toBeTruthy();
  expect(
    (
      screen.getByRole("button", {
        name: "Mark all as read",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
});

it("shows an error and loads the notifications on retry", async () => {
  let attempts = 0;
  stubFetch(unreadCountRoute(1), (url) => {
    if (!url.pathname.endsWith("/notifications")) return null;
    attempts += 1;
    return attempts === 1
      ? errJson(500)
      : okJson({ notifications: [liked], nextCursor: null });
  });
  openNotifications();

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Could not load your notifications. Please try again.",
  );
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));

  expect(
    await screen.findByRole("link", {
      name: "Jamie Vardy liked your post (unread)",
    }),
  ).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("loads more notifications from the next page", async () => {
  stubFetch(
    unreadCountRoute(2),
    notificationsRoute({
      first: { notifications: [liked], nextCursor: "c1" },
      c1: [reply],
    }),
  );
  openNotifications();
  await screen.findByRole("link", {
    name: "Jamie Vardy liked your post (unread)",
  });

  fireEvent.click(
    screen.getByRole("button", { name: "Load more notifications" }),
  );

  expect(
    await screen.findByRole("link", {
      name: "Jamie Vardy replied to your comment (unread)",
    }),
  ).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(
    screen.queryByRole("button", { name: "Load more notifications" }),
  ).toBeNull();
});
