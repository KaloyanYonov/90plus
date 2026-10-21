// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import SearchPage, { SEARCH_DEBOUNCE_MS } from "./SearchPage";
import {
  buildUserResult,
  errJson,
  okJson,
  stubFetch,
  userSearchRoute,
  type FetchRoute,
} from "../test/fixtures";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function LocationSearch() {
  return <span data-testid="location">{useLocation().search}</span>;
}

function openSearch(initialPath = "/search") {
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <LocationSearch />
      <Routes>
        <Route path="/search" element={<SearchPage />} />
        <Route path="/profile/:id" element={<h1>Profile</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

function typeQuery(value: string) {
  fireEvent.change(screen.getByLabelText("Search people"), {
    target: { value },
  });
}

async function settle(milliseconds = SEARCH_DEBOUNCE_MS) {
  await act(async () => {
    vi.advanceTimersByTime(milliseconds);
  });
}

const kalo = buildUserResult({
  id: 11,
  username: "kalo",
  firstName: "Kaloyan",
  lastName: "Yonov",
});
const bigkalo = buildUserResult({ id: 12, username: "bigkalo" });

it("invites you to search before anything is typed", () => {
  stubFetch();
  openSearch();

  expect(
    screen.getByText(
      "Type at least 2 characters to find people by their name or username.",
    ),
  ).toBeTruthy();
});

it("waits for typing to stop and searches only for the final query", async () => {
  const fetch = stubFetch(userSearchRoute({ kal: [kalo] }));
  openSearch();

  typeQuery("k");
  await settle(100);
  typeQuery("ka");
  await settle(100);
  typeQuery("kal");
  expect(fetch).not.toHaveBeenCalled();

  await settle();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0]![0]).toBe("http://localhost:4000/users?q=kal");
});

it("does not search for a query below the minimum length", async () => {
  const fetch = stubFetch(userSearchRoute());
  openSearch();

  typeQuery("k");
  await settle();

  expect(fetch).not.toHaveBeenCalled();
  expect(
    screen.getByText(
      "Type at least 2 characters to find people by their name or username.",
    ),
  ).toBeTruthy();
});

it("lists the people it found with a link to each profile", async () => {
  stubFetch(userSearchRoute({ kalo: [kalo, bigkalo] }));
  openSearch();

  typeQuery("kalo");
  await settle();

  const results = screen.getByRole("list", { name: "People" });
  expect(results.textContent).toContain("Kaloyan Yonov");
  expect(results.textContent).toContain("@kalo");
  expect(results.textContent).toContain("No Name #12");
  expect(
    screen.getByRole("link", { name: /Kaloyan Yonov/ }).getAttribute("href"),
  ).toBe("/profile/11");
});

it("says when nothing matches", async () => {
  stubFetch(userSearchRoute({ nobody: [] }));
  openSearch();

  typeQuery("nobody");
  await settle();

  expect(screen.getByText('No people match "nobody".')).toBeTruthy();
});

it("allows a retry after the search fails", async () => {
  let attempts = 0;
  const failingSearch: FetchRoute = (url) => {
    if (!url.pathname.endsWith("/users")) return null;
    attempts += 1;
    return attempts > 1
      ? okJson({ users: [kalo], nextCursor: null })
      : errJson(500);
  };
  stubFetch(failingSearch);
  openSearch();

  typeQuery("kalo");
  await settle();
  expect(screen.getByRole("alert").textContent).toBe(
    "Could not search right now. Please try again.",
  );

  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await act(async () => {});
  expect(screen.getByRole("list", { name: "People" }).textContent).toContain(
    "@kalo",
  );
});

it("keeps the newest results when an older search answers late", async () => {
  const resolvers: Array<(users: unknown) => void> = [];
  const fetch = vi.fn((input: RequestInfo | URL) => {
    const url = new URL(String(input));
    const query = url.searchParams.get("q");
    return new Promise((resolve) => {
      resolvers.push(() =>
        resolve({
          ok: true,
          status: 200,
          json: async () => ({
            users: [buildUserResult({ id: 1, username: `${query}-result` })],
            nextCursor: null,
          }),
        }),
      );
    });
  });
  vi.stubGlobal("fetch", fetch);
  openSearch();

  typeQuery("kalo");
  await settle();
  typeQuery("alex");
  await settle();
  expect(resolvers).toHaveLength(2);

  await act(async () => {
    resolvers[1]!(undefined);
  });
  await act(async () => {
    resolvers[0]!(undefined);
  });

  const results = screen.getByRole("list", { name: "People" });
  expect(results.textContent).toContain("@alex-result");
  expect(results.textContent).not.toContain("@kalo-result");
});

it("loads the next page of people and keeps the ones already shown", async () => {
  stubFetch(
    userSearchRoute({
      kalo: { users: [kalo], nextCursor: "a2Fsbw.11" },
      "kalo:a2Fsbw.11": { users: [bigkalo], nextCursor: null },
    }),
  );
  openSearch();

  typeQuery("kalo");
  await settle();

  fireEvent.click(screen.getByRole("button", { name: "Load more people" }));
  await act(async () => {});

  const results = screen.getByRole("list", { name: "People" });
  expect(results.textContent).toContain("@kalo");
  expect(results.textContent).toContain("@bigkalo");
  expect(screen.queryByRole("button", { name: "Load more people" })).toBeNull();
});

it("drops the results when the query is cleared", async () => {
  stubFetch(userSearchRoute({ kalo: [kalo] }));
  openSearch();

  typeQuery("kalo");
  await settle();
  expect(screen.getByRole("list", { name: "People" })).toBeTruthy();

  typeQuery("");
  await settle();

  expect(screen.queryByRole("list", { name: "People" })).toBeNull();
  expect(
    screen.getByText(
      "Type at least 2 characters to find people by their name or username.",
    ),
  ).toBeTruthy();
});

it("searches the query the address bar already carries", async () => {
  const fetch = stubFetch(userSearchRoute({ kalo: [kalo] }));
  openSearch("/search?q=kalo");

  await act(async () => {});

  expect(fetch).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("list", { name: "People" }).textContent).toContain(
    "@kalo",
  );
});

it("mirrors the debounced query in the address bar", async () => {
  stubFetch(userSearchRoute({ kalo: [kalo] }));
  openSearch();

  typeQuery("kalo");
  await settle();
  expect(screen.getByTestId("location").textContent).toBe("?q=kalo");

  typeQuery("");
  await settle();
  expect(screen.getByTestId("location").textContent).toBe("");
});
