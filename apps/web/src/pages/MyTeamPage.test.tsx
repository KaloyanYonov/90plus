// @vitest-environment jsdom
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
import MyTeamPage from "./MyTeamPage";
import { ViewerContext } from "../context/ViewerContext";
import { errJson, okJson, profile, route, stubFetch } from "../test/fixtures";
import type { MyTeam, TeamMatch } from "../services/teams";

const team = {
  id: 10,
  externalId: 57,
  name: "Arsenal FC",
  shortName: "Arsenal",
  tla: "ARS",
  crestUrl: null,
};
const opponent = {
  externalId: 61,
  name: "Chelsea FC",
  shortName: "Chelsea",
  tla: "CHE",
  crestUrl: null,
};
const fixture: TeamMatch = {
  id: 1,
  utcDate: "2026-11-01T19:00:00Z",
  status: "TIMED",
  matchday: 11,
  competition: { name: "Premier League", code: "PL" },
  homeTeam: team,
  awayTeam: opponent,
  score: { home: null, away: null },
};
const data: MyTeam = {
  team,
  nextFixture: fixture,
  results: [
    { ...fixture, id: 2, status: "FINISHED", score: { home: 2, away: 1 } },
    {
      ...fixture,
      id: 3,
      status: "FINISHED",
      homeTeam: opponent,
      awayTeam: team,
      score: { home: 2, away: 1 },
    },
    { ...fixture, id: 4, status: "FINISHED", score: { home: 0, away: 0 } },
  ],
};

function page(viewerProfile = profile) {
  return (
    <MemoryRouter>
      <ViewerContext.Provider
        value={{ id: 7, profile: viewerProfile, refresh: async () => {} }}
      >
        <MyTeamPage />
      </ViewerContext.Provider>
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows a loading state then the next fixture and results, with authenticated requests", async () => {
  const fetch = stubFetch(route("/me/team", () => okJson(data)));
  render(page());
  expect(screen.getByText("Loading your team...")).toBeTruthy();
  expect(
    await screen.findByRole("heading", { name: "Arsenal FC" }),
  ).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/me/team", {
    credentials: "include",
  });
  const next = screen.getByRole("region", { name: "Next fixture" });
  expect(within(next).getByLabelText("Versus")).toBeTruthy();
  expect(next.textContent).toContain("Arsenal");
  expect(next.textContent).toContain("Chelsea");
  expect(next.querySelector("time")?.getAttribute("datetime")).toBe(
    fixture.utcDate,
  );
  const results = screen.getByRole("list", { name: "Latest league results" });
  expect(within(results).getAllByRole("listitem")).toHaveLength(3);
  for (const outcome of ["Win", "Loss", "Draw"])
    expect(within(results).getByText(outcome)).toBeTruthy();
  expect(within(results).getByLabelText("Score: 0 to 0")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Edit profile" })).toBeNull();
});

it("prompts users without a favorite team to edit their profile", async () => {
  stubFetch(
    route("/me/team", () =>
      okJson({ team: null, nextFixture: null, results: [] }),
    ),
  );
  render(page());
  expect(
    await screen.findByRole("heading", {
      name: "You haven't selected a favorite team",
    }),
  ).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Edit profile" }).getAttribute("href"),
  ).toBe("/profile/edit");
  expect(screen.queryByRole("region", { name: "Latest results" })).toBeNull();
});

it("shows explicit empty fixture and result states", async () => {
  stubFetch(
    route("/me/team", () => okJson({ team, nextFixture: null, results: [] })),
  );
  render(page());
  expect(
    await screen.findByText(
      "No upcoming league fixture is available yet. Check back later.",
    ),
  ).toBeTruthy();
  expect(
    screen.getByText("No league results are available from the past year."),
  ).toBeTruthy();
});

it("labels an unconfirmed kick-off time", async () => {
  stubFetch(
    route("/me/team", () =>
      okJson({ ...data, nextFixture: { ...fixture, status: "SCHEDULED" } }),
    ),
  );
  render(page());
  expect(await screen.findByText(/Kick-off time to be confirmed/)).toBeTruthy();
});

it.each(["server", "network"])(
  "allows retries after a %s failure without showing the no-team prompt",
  async (failure) => {
    let attempts = 0;
    stubFetch(
      route("/me/team", () => {
        if (++attempts > 1) return okJson(data);
        if (failure === "network") return Promise.reject(new Error("Offline"));
        return errJson(503);
      }),
    );
    render(page());
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Could not load your team's matches",
    );
    expect(
      screen.queryByText("You haven't selected a favorite team"),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("heading", { name: "Arsenal FC" }),
    ).toBeTruthy();
  },
);

it("ignores an outdated response when the favorite team changes", async () => {
  let resolveFirst!: (response: Awaited<ReturnType<typeof okJson>>) => void;
  const fetch = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<Awaited<ReturnType<typeof okJson>>>((resolve) => {
          resolveFirst = resolve;
        }),
    )
    .mockResolvedValueOnce(
      okJson({ ...data, team: { ...team, id: 13, name: "Real Madrid" } }),
    );
  vi.stubGlobal("fetch", fetch);
  const { rerender } = render(page());
  rerender(page({ ...profile, favoriteTeam: { ...team, id: 13 } }));
  expect(
    await screen.findByRole("heading", { name: "Real Madrid" }),
  ).toBeTruthy();
  await act(async () => {
    resolveFirst(await okJson(data));
  });
  expect(screen.queryByRole("heading", { name: "Arsenal FC" })).toBeNull();
});
