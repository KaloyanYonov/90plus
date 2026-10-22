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
import GroupsPage from "./GroupsPage";
import { errJson, okJson, stubFetch } from "../test/fixtures";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const group = {
  id: 4,
  name: "Match day",
  description: "Football chat",
  memberCount: 1,
  isMember: false,
  isCreator: false,
};

function openGroups() {
  render(
    <MemoryRouter initialEntries={["/groups"]}>
      <Routes>
        <Route path="/groups" element={<GroupsPage />} />
        <Route path="/groups/:groupId" element={<h1>Group feed</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

it("lists public groups and joins without invitations", async () => {
  const fetch = stubFetch((url, init) => {
    if (url.pathname === "/groups") return okJson({ groups: [group] });
    if (url.pathname === "/groups/4/join" && init?.method === "POST")
      return okJson({ group: { ...group, memberCount: 2, isMember: true } });
    return null;
  });
  openGroups();
  expect(await screen.findByText("Football chat")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Match day" }).getAttribute("href"),
  ).toBe("/groups/4");
  fireEvent.click(screen.getByRole("button", { name: "Join Match day" }));
  expect(
    await screen.findByRole("button", { name: "Leave Match day" }),
  ).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Open group" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Groups" })).toBeTruthy();
  expect(screen.getByText("2 members")).toBeTruthy();
  expect(
    fetch.mock.calls.some(
      ([, init]) => init?.method === "POST" && init.credentials === "include",
    ),
  ).toBe(true);
});

it("creates a group and opens its feed", async () => {
  const fetch = stubFetch((url, init) =>
    url.pathname === "/groups"
      ? okJson(
          init?.method === "POST"
            ? { group: { ...group, isCreator: true, isMember: true } }
            : { groups: [] },
        )
      : null,
  );
  openGroups();
  await screen.findByText("No groups yet. Create the first one.");
  expect(screen.queryByRole("form", { name: "Create group" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Create group" }));
  const dialog = within(screen.getByRole("dialog", { name: "Create group" }));
  fireEvent.change(dialog.getByLabelText("Group name"), {
    target: { value: "Match day" },
  });
  fireEvent.change(dialog.getByLabelText("Description (optional)"), {
    target: { value: "Football chat" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Create group" }));
  expect(
    await screen.findByRole("heading", { name: "Group feed" }),
  ).toBeTruthy();
  const sent = fetch.mock.calls.find(([, init]) => init?.method === "POST");
  expect(JSON.parse(String(sent?.[1]?.body))).toEqual({
    name: "Match day",
    description: "Football chat",
  });
});

it("shows join errors and lets the user retry", async () => {
  let attempts = 0;
  stubFetch((url) => {
    if (url.pathname === "/groups") return okJson({ groups: [group] });
    if (url.pathname.endsWith("/join"))
      return ++attempts === 1
        ? errJson(500, { error: "Please retry" })
        : okJson({ group: { ...group, isMember: true } });
    return null;
  });
  openGroups();
  fireEvent.click(
    await screen.findByRole("button", { name: "Join Match day" }),
  );
  expect((await screen.findByRole("alert")).textContent).toBe("Please retry");
  await waitFor(() =>
    expect(
      screen
        .getByRole("button", { name: "Join Match day" })
        .hasAttribute("disabled"),
    ).toBe(false),
  );
  fireEvent.click(screen.getByRole("button", { name: "Join Match day" }));
  expect(
    await screen.findByRole("button", { name: "Leave Match day" }),
  ).toBeTruthy();
});

it("leaves a joined group without navigating and updates the member count", async () => {
  const fetch = stubFetch((url, init) => {
    if (url.pathname === "/groups")
      return okJson({ groups: [{ ...group, isMember: true, memberCount: 2 }] });
    if (url.pathname === "/groups/4/membership" && init?.method === "DELETE")
      return okJson({ group });
    return null;
  });
  openGroups();
  fireEvent.click(
    await screen.findByRole("button", { name: "Leave Match day" }),
  );
  expect(
    await screen.findByRole("button", { name: "Join Match day" }),
  ).toBeTruthy();
  expect(screen.getByText("1 member")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Groups" })).toBeTruthy();
  expect(
    fetch.mock.calls.some(
      ([url, init]) =>
        String(url).endsWith("/groups/4/membership") &&
        init?.method === "DELETE" &&
        init.credentials === "include",
    ),
  ).toBe(true);
});

it("disables leaving for creators while keeping the card link available", async () => {
  stubFetch((url) =>
    url.pathname === "/groups"
      ? okJson({ groups: [{ ...group, isMember: true, isCreator: true }] })
      : null,
  );
  openGroups();
  const leave = await screen.findByRole("button", { name: "Leave Match day" });
  expect(leave.hasAttribute("disabled")).toBe(true);
  expect(leave.getAttribute("title")).toBe(
    "Creators cannot leave their own group",
  );
  expect(leave.closest("a")).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: "Match day" }));
  expect(
    await screen.findByRole("heading", { name: "Group feed" }),
  ).toBeTruthy();
});

it("keeps creation errors inside the modal and allows retry", async () => {
  let attempts = 0;
  stubFetch((url, init) => {
    if (url.pathname !== "/groups") return null;
    if (init?.method !== "POST") return okJson({ groups: [] });
    return ++attempts === 1
      ? errJson(500, { error: "Could not save group" })
      : okJson({ group });
  });
  openGroups();
  fireEvent.click(screen.getByRole("button", { name: "Create group" }));
  const dialog = within(screen.getByRole("dialog", { name: "Create group" }));
  fireEvent.change(dialog.getByLabelText("Group name"), {
    target: { value: "Match day" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Create group" }));
  expect((await dialog.findByRole("alert")).textContent).toBe(
    "Could not save group",
  );
  expect(screen.getByRole("heading", { name: "Groups" })).toBeTruthy();
  fireEvent.click(dialog.getByRole("button", { name: "Create group" }));
  expect(
    await screen.findByRole("heading", { name: "Group feed" }),
  ).toBeTruthy();
});
