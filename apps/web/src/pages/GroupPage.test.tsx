// @vitest-environment jsdom
import "../test/dialogStub";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import GroupPage from "./GroupPage";
import PostPage from "./PostPage";
import TeamsProvider from "../context/TeamsProvider";
import ViewerProvider from "../context/ViewerProvider";
import {
  buildComment,
  buildPost,
  buildUserResult,
  catalogRoute,
  commentsRoute,
  okJson,
  sessionRoutes,
  stubFetch,
  viewerRoute,
  type FetchRoute,
} from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const group = {
  id: 4,
  name: "Match day",
  description: "Football chat",
  creatorId: 7,
  memberCount: 1,
  isMember: false,
  isCreator: false,
};
const post = buildPost({ id: 9, groupId: 4, content: "Only in this group" });
const creator = buildUserResult({
  id: 7,
  username: "kalo",
  firstName: "Kalo",
  lastName: "Yonov",
});
const sam = buildUserResult({ id: 8, username: "sam", firstName: "Sam" });

function routes(isMember = false, isCreator = false): FetchRoute {
  return (url, init) => {
    if ((init?.method ?? "GET") !== "GET") return null;
    for (const session of sessionRoutes) {
      const response = session(url, init);
      if (response) return response;
    }
    if (url.pathname === "/groups/4")
      return okJson({ group: { ...group, isMember, isCreator } });
    if (url.pathname === "/groups/4/posts")
      return okJson({ posts: [post], nextCursor: null });
    if (url.pathname === "/groups/4/posts/9") return okJson({ post });
    if (url.pathname === "/groups/4/members")
      return okJson({ members: [creator] });
    return null;
  };
}

function openGroup(path = "/groups/4") {
  render(
    <MemoryRouter initialEntries={[path]}>
      <TeamsProvider>
        <ViewerProvider>
          <Routes>
            <Route path="/groups" element={<h1>All groups</h1>} />
            <Route path="/groups/:groupId" element={<GroupPage />} />
            <Route
              path="/groups/:groupId/posts/:postId"
              element={<PostPage />}
            />
          </Routes>
        </ViewerProvider>
      </TeamsProvider>
    </MemoryRouter>,
  );
}

it("lets nonmembers read and links posts to group URLs with reactions disabled", async () => {
  stubFetch(routes());
  openGroup();
  expect(await screen.findByText("Only in this group")).toBeTruthy();
  expect(
    screen
      .getByRole("link", { name: "View post by Alex Smith" })
      .getAttribute("href"),
  ).toBe("/groups/4/posts/9");
  expect(
    screen.getByRole("button", { name: "Like" }).hasAttribute("disabled"),
  ).toBe(true);
  expect(screen.queryByRole("button", { name: "New group post" })).toBeNull();
  expect(screen.getByRole("button", { name: "Join group" })).toBeTruthy();
});

it("joins and leaves, updating participation controls", async () => {
  stubFetch(routes(), (url, init) => {
    if (url.pathname.endsWith("/join"))
      return okJson({ group: { ...group, isMember: true, memberCount: 2 } });
    if (url.pathname.endsWith("/membership") && init?.method === "DELETE")
      return okJson({ group });
    return null;
  });
  openGroup();
  fireEvent.click(await screen.findByRole("button", { name: "Join group" }));
  expect(
    await screen.findByRole("button", { name: "New group post" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Like" }).hasAttribute("disabled"),
  ).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Leave group" }));
  expect(
    await screen.findByRole("button", { name: "Join group" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Like" }).hasAttribute("disabled"),
  ).toBe(true);
});

it("publishes through the group endpoint and keeps the creator from leaving", async () => {
  const fetch = stubFetch(routes(true, true), catalogRoute, (url, init) =>
    url.pathname === "/groups/4/posts" && init?.method === "POST"
      ? okJson({
          post: buildPost({
            id: 10,
            groupId: 4,
            content: "New group discussion",
          }),
        })
      : null,
  );
  openGroup();
  fireEvent.click(
    await screen.findByRole("button", { name: "New group post" }),
  );
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("What's on your mind?"), {
    target: { value: "New group discussion" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Post" }));
  expect(await screen.findByText("New group discussion")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Leave group" })).toBeNull();
  const sent = fetch.mock.calls.find(([, init]) => init?.method === "POST");
  expect(String(sent?.[0])).toBe("http://localhost:4000/groups/4/posts");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("lets the creator search, add, and remove a member", async () => {
  stubFetch(routes(true, true), (url, init) => {
    if (url.pathname === "/users")
      return okJson({ users: [sam], nextCursor: null });
    if (url.pathname === "/groups/4/members" && init?.method === "POST")
      return okJson({ members: [creator, sam] });
    if (url.pathname === "/groups/4/members/8" && init?.method === "DELETE")
      return okJson({ members: [creator] });
    return null;
  });
  openGroup();
  expect(screen.queryByLabelText("Find people to add")).toBeNull();
  fireEvent.click(await screen.findByRole("button", { name: "Members" }));
  const dialog = within(screen.getByRole("dialog", { name: "Members" }));
  const search = await dialog.findByLabelText("Find people to add");
  fireEvent.change(search, { target: { value: "sam" } });
  fireEvent.click(await screen.findByRole("button", { name: "Add sam" }));
  fireEvent.click(await screen.findByRole("button", { name: "Remove sam" }));
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: "Remove sam" })).toBeNull(),
  );
  expect(screen.getByText("Public group · 1 member")).toBeTruthy();
  fireEvent.click(dialog.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("region", { name: "Group members" })).toBeNull();
});

it("lets the creator rename the group and delete it after confirming", async () => {
  const fetch = stubFetch(routes(true, true), (url, init) => {
    if (url.pathname !== "/groups/4") return null;
    if (init?.method === "PUT")
      return okJson({
        group: { ...group, isMember: true, isCreator: true, name: "Renamed" },
      });
    return init?.method === "DELETE" ? okJson({ deleted: 4 }) : null;
  });
  openGroup();
  fireEvent.click(await screen.findByRole("button", { name: "Edit group" }));
  const editor = within(screen.getByRole("dialog", { name: "Edit group" }));
  expect(editor.getByLabelText("Group name").getAttribute("value")).toBe(
    "Match day",
  );
  fireEvent.change(editor.getByLabelText("Group name"), {
    target: { value: "Renamed" },
  });
  fireEvent.click(editor.getByRole("button", { name: "Edit group" }));
  expect(await screen.findByRole("heading", { name: "Renamed" })).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Delete group" }));
  fireEvent.click(
    within(screen.getByRole("dialog", { name: "Delete group" })).getByRole(
      "button",
      { name: "Delete group" },
    ),
  );
  expect(
    await screen.findByRole("heading", { name: "All groups" }),
  ).toBeTruthy();
  const methods = fetch.mock.calls
    .filter(([url]) => String(url) === "http://localhost:4000/groups/4")
    .map(([, init]) => init?.method);
  expect(methods).toContain("PUT");
  expect(methods).toContain("DELETE");
});

it("loads members only when opening the modal and allows public viewing without management", async () => {
  const fetch = stubFetch(routes());
  openGroup();
  const members = await screen.findByRole("button", { name: "Members" });
  expect(screen.queryByRole("region", { name: "Group members" })).toBeNull();
  expect(
    fetch.mock.calls.some(([url]) => String(url).endsWith("/members")),
  ).toBe(false);
  fireEvent.click(members);
  const dialog = within(screen.getByRole("dialog", { name: "Members" }));
  expect(
    (await dialog.findByRole("link", { name: /Kalo Yonov/ })).getAttribute(
      "href",
    ),
  ).toBe("/profile/7");
  expect(dialog.getByText("Creator")).toBeTruthy();
  expect(
    dialog.getByRole("img", { name: "Kalo Yonov profile picture" }),
  ).toBeTruthy();
  expect(dialog.queryByLabelText("Find people to add")).toBeNull();
  expect(dialog.queryByRole("button", { name: /Remove/ })).toBeNull();
  fireEvent.click(dialog.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(members);
  expect(await screen.findByRole("link", { name: /Kalo Yonov/ })).toBeTruthy();
  expect(
    fetch.mock.calls.filter(([url]) => String(url).endsWith("/members")),
  ).toHaveLength(2);
});

it("opens a group post with comments in read-only mode for nonmembers", async () => {
  const fetch = stubFetch(
    routes(),
    viewerRoute,
    commentsRoute({
      9: [
        buildComment({
          id: 1,
          postId: 9,
          content: "Group comment",
          replyCount: 1,
        }),
      ],
    }),
  );
  openGroup("/groups/4/posts/9");
  expect(await screen.findByText("Group comment")).toBeTruthy();
  expect(
    screen
      .getByRole("button", { name: "Add comment" })
      .hasAttribute("disabled"),
  ).toBe(true);
  expect(
    screen.getByRole("button", { name: "Reply" }).hasAttribute("disabled"),
  ).toBe(true);
  for (const button of screen.getAllByRole("button", { name: "Like" }))
    expect(button.hasAttribute("disabled")).toBe(true);
  expect(
    screen
      .getByRole("button", { name: "Show 1 reply" })
      .hasAttribute("disabled"),
  ).toBe(false);
  expect(
    fetch.mock.calls.some(([url]) => String(url).endsWith("/groups/4/posts/9")),
  ).toBe(true);
});
