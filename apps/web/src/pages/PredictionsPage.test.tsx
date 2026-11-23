// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import PredictionsPage from "./PredictionsPage";
import { errJson, okJson, stubFetch, type FetchRoute } from "../test/fixtures";
import type {
  MyPredictions,
  Prediction,
  PredictionFixture,
  PredictionFixtures,
} from "../services/predictions";

const arsenal = {
  externalId: 57,
  name: "Arsenal FC",
  shortName: "Arsenal",
  tla: "ARS",
  crestUrl: null,
};
const chelsea = {
  externalId: 61,
  name: "Chelsea FC",
  shortName: "Chelsea",
  tla: "CHE",
  crestUrl: null,
};
const realMadrid = {
  externalId: 86,
  name: "Real Madrid CF",
  shortName: "Real Madrid",
  tla: "RMA",
  crestUrl: null,
};
const barcelona = {
  externalId: 81,
  name: "FC Barcelona",
  shortName: "Barça",
  tla: "FCB",
  crestUrl: null,
};

function fixture(
  overrides: Partial<PredictionFixture> & { id: number },
): PredictionFixture {
  return {
    utcDate: "2026-11-28T15:00:00Z",
    status: "TIMED",
    matchday: 13,
    competition: { name: "Premier League", code: "PL" },
    homeTeam: arsenal,
    awayTeam: chelsea,
    score: { home: null, away: null },
    weekStart: "2026-11-23",
    prediction: null,
    ...overrides,
  };
}

function prediction(
  overrides: Partial<Prediction> & { matchId: number },
): Prediction {
  return {
    competition: { code: "PL", name: "Premier League" },
    kickoffAt: "2026-11-21T15:00:00.000Z",
    homeTeam: { ...arsenal, id: 1 },
    awayTeam: { ...chelsea, id: 2 },
    predicted: { home: 2, away: 1 },
    result: null,
    points: null,
    status: "pending",
    ...overrides,
  };
}

const board: PredictionFixtures = {
  weeklyLimit: 10,
  weeks: [
    { start: "2026-11-23", used: 1 },
    { start: "2026-11-30", used: 0 },
  ],
  fixtures: [
    fixture({ id: 1, prediction: { home: 1, away: 1 } }),
    fixture({
      id: 2,
      utcDate: "2026-11-29T20:00:00Z",
      competition: { name: "La Liga", code: "PD" },
      homeTeam: realMadrid,
      awayTeam: barcelona,
    }),
    fixture({
      id: 3,
      utcDate: "2026-12-01T19:00:00Z",
      weekStart: "2026-11-30",
      homeTeam: chelsea,
      awayTeam: arsenal,
    }),
  ],
};

const mine: MyPredictions = {
  kalos: 4,
  predictions: [
    prediction({
      matchId: 1,
      kickoffAt: "2026-11-28T15:00:00.000Z",
      predicted: { home: 1, away: 1 },
    }),
    prediction({
      matchId: 50,
      result: { home: 2, away: 1 },
      points: 3,
      status: "settled",
    }),
    prediction({
      matchId: 51,
      kickoffAt: "2026-11-20T15:00:00.000Z",
      result: { home: 0, away: 0 },
      points: 1,
      status: "settled",
      predicted: { home: 1, away: 1 },
    }),
    prediction({
      matchId: 52,
      kickoffAt: "2026-11-19T15:00:00.000Z",
      result: null,
      points: 0,
      status: "void",
    }),
  ],
};

function predictionRoutes(
  options: {
    board?: () => ReturnType<typeof okJson>;
    mine?: () => ReturnType<typeof okJson>;
    save?: (matchId: number, body: unknown) => ReturnType<typeof okJson>;
    remove?: (matchId: number) => ReturnType<typeof okJson>;
  } = {},
): FetchRoute {
  return (url, init) => {
    const method = init?.method ?? "GET";
    if (url.pathname.endsWith("/predictions/fixtures"))
      return (options.board ?? (() => okJson(board)))();
    if (url.pathname.endsWith("/me/predictions"))
      return (options.mine ?? (() => okJson(mine)))();
    const matchId = Number(/\/predictions\/(\d+)$/.exec(url.pathname)?.[1]);
    if (!matchId) return null;
    if (method === "PUT" && options.save)
      return options.save(matchId, JSON.parse(String(init?.body)));
    if (method === "DELETE" && options.remove) return options.remove(matchId);
    return null;
  };
}

function savedPrediction(matchId: number, body: unknown) {
  const source = board.fixtures.find((entry) => entry.id === matchId)!;
  return okJson({
    prediction: prediction({
      matchId,
      kickoffAt: source.utcDate.replace("Z", ".000Z"),
      homeTeam: { ...source.homeTeam, id: 1 },
      awayTeam: { ...source.awayTeam, id: 2 },
      predicted: body as Prediction["predicted"],
    }),
  });
}

function renderPage() {
  render(
    <MemoryRouter>
      <PredictionsPage />
    </MemoryRouter>,
  );
}

function weekUsage() {
  return screen.getByRole("list", { name: "Weekly predictions used" })
    .textContent;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows the Kalos balance, weekly usage, league tabs and prediction history", async () => {
  const fetch = stubFetch(predictionRoutes());
  renderPage();
  expect(screen.getByText("Loading fixtures...")).toBeTruthy();

  expect(
    (await screen.findByLabelText("Kalos balance: 4")).textContent,
  ).toContain("Kalos");
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:4000/predictions/fixtures",
    { credentials: "include" },
  );
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/me/predictions", {
    credentials: "include",
  });
  expect(weekUsage()).toContain("1/10");
  expect(weekUsage()).toContain("0/10");

  const tabs = screen.getAllByRole("tab");
  expect(tabs.map((tab) => tab.textContent)).toEqual([
    "La Liga",
    "Premier League",
  ]);
  expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
  const laLiga = screen.getByRole("list", { name: "La Liga fixtures" });
  expect(within(laLiga).getAllByRole("article")).toHaveLength(1);
  expect(within(laLiga).getByRole("button", { name: "Predict" })).toBeTruthy();

  fireEvent.click(screen.getByRole("tab", { name: "Premier League" }));
  const premier = screen.getByRole("list", { name: "Premier League fixtures" });
  const predicted = within(premier).getByRole("article", {
    name: "Arsenal vs Chelsea",
  });
  expect(
    (within(predicted).getByLabelText("Arsenal goals") as HTMLInputElement)
      .value,
  ).toBe("1");
  expect(
    within(predicted).getByRole("button", { name: "Remove" }),
  ).toBeTruthy();
  expect(
    (
      within(predicted).getByRole("button", {
        name: "Save",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);

  const history = within(
    screen.getByRole("list", { name: "Your predictions" }),
  );
  expect(history.getAllByRole("listitem")).toHaveLength(4);
  for (const badge of ["Pending", "+3 Kalos", "+1 Kalos", "Void"])
    expect(history.getByText(badge)).toBeTruthy();
  expect(history.getAllByText(/Final score: 2 - 1/)).toHaveLength(1);
});

it("makes a new prediction and updates the weekly usage and history", async () => {
  const fetch = stubFetch(predictionRoutes({ save: savedPrediction }));
  renderPage();

  const row = within(
    await screen.findByRole("article", { name: "Real Madrid vs Barça" }),
  );
  const predict = row.getByRole("button", {
    name: "Predict",
  }) as HTMLButtonElement;
  expect(predict.disabled).toBe(true);
  fireEvent.change(row.getByLabelText("Real Madrid goals"), {
    target: { value: "3" },
  });
  fireEvent.change(row.getByLabelText("Barça goals"), {
    target: { value: "21" },
  });
  expect(predict.disabled).toBe(true);
  fireEvent.change(row.getByLabelText("Barça goals"), {
    target: { value: "0" },
  });
  fireEvent.click(predict);

  expect((await row.findByRole("status")).textContent).toBe("Prediction saved");
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/predictions/2", {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ home: 3, away: 0 }),
  });
  expect(weekUsage()).toContain("2/10");
  expect(row.getByRole("button", { name: "Remove" })).toBeTruthy();
  const history = within(
    screen.getByRole("list", { name: "Your predictions" }),
  );
  expect(history.getAllByRole("listitem")).toHaveLength(5);
  expect(history.getByText("Real Madrid vs Barça")).toBeTruthy();
});

it("edits and removes an existing prediction", async () => {
  const fetch = stubFetch(
    predictionRoutes({
      save: savedPrediction,
      remove: () =>
        Promise.resolve({ ok: true, status: 204, json: async () => ({}) }),
    }),
  );
  renderPage();
  fireEvent.click(await screen.findByRole("tab", { name: "Premier League" }));
  const row = within(
    screen.getByRole("article", { name: "Arsenal vs Chelsea" }),
  );

  fireEvent.change(row.getByLabelText("Arsenal goals"), {
    target: { value: "2" },
  });
  fireEvent.click(row.getByRole("button", { name: "Save" }));
  expect((await row.findByRole("status")).textContent).toBe("Prediction saved");
  expect(weekUsage()).toContain("1/10");
  const history = () =>
    within(screen.getByRole("list", { name: "Your predictions" }))
      .getAllByRole("listitem")
      .map((item) => item.textContent);
  expect(history()).toHaveLength(4);
  expect(history()[0]).toContain("Pending");
  expect(history()[0]).toContain("Your pick: 2 - 1");

  fireEvent.click(row.getByRole("button", { name: "Remove" }));
  expect(await row.findByText("Prediction removed")).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith("http://localhost:4000/predictions/1", {
    method: "DELETE",
    credentials: "include",
  });
  expect(weekUsage()).toContain("0/10");
  expect((row.getByLabelText("Arsenal goals") as HTMLInputElement).value).toBe(
    "",
  );
  expect(row.getByRole("button", { name: "Predict" })).toBeTruthy();
  expect(history()).toHaveLength(3);
  expect(history().some((text) => text?.includes("Pending"))).toBe(false);
});

it("locks new picks in a full week but still allows editing and other weeks", async () => {
  stubFetch(
    predictionRoutes({
      board: () =>
        okJson({
          ...board,
          weeks: [
            { start: "2026-11-23", used: 10 },
            { start: "2026-11-30", used: 0 },
          ],
        }),
    }),
  );
  renderPage();

  const laLiga = within(
    await screen.findByRole("article", { name: "Real Madrid vs Barça" }),
  );
  expect(laLiga.getByText(/Weekly limit reached/)).toBeTruthy();
  expect(
    (laLiga.getByLabelText("Real Madrid goals") as HTMLInputElement).disabled,
  ).toBe(true);
  expect(laLiga.queryByRole("button", { name: "Predict" })).toBeNull();

  fireEvent.click(screen.getByRole("tab", { name: "Premier League" }));
  const existing = within(
    screen.getByRole("article", { name: "Arsenal vs Chelsea" }),
  );
  expect(
    (existing.getByLabelText("Arsenal goals") as HTMLInputElement).disabled,
  ).toBe(false);
  expect(existing.getByRole("button", { name: "Remove" })).toBeTruthy();
  const nextWeek = within(
    screen.getByRole("article", { name: "Chelsea vs Arsenal" }),
  );
  expect(nextWeek.getByRole("button", { name: "Predict" })).toBeTruthy();
});

it("shows the server's reason when a prediction is rejected", async () => {
  stubFetch(
    predictionRoutes({
      save: () =>
        errJson(409, { error: "This match is no longer open for predictions" }),
    }),
  );
  renderPage();
  const row = within(
    await screen.findByRole("article", { name: "Real Madrid vs Barça" }),
  );
  fireEvent.change(row.getByLabelText("Real Madrid goals"), {
    target: { value: "1" },
  });
  fireEvent.change(row.getByLabelText("Barça goals"), {
    target: { value: "1" },
  });
  fireEvent.click(row.getByRole("button", { name: "Predict" }));

  expect((await row.findByRole("alert")).textContent).toBe(
    "This match is no longer open for predictions",
  );
  expect(weekUsage()).toContain("1/10");
  expect(row.getByRole("button", { name: "Predict" })).toBeTruthy();
});

it.each(["server", "network"])(
  "allows retries after a %s failure",
  async (failure) => {
    let attempts = 0;
    stubFetch(
      predictionRoutes({
        board: () => {
          if (++attempts > 1) return okJson(board);
          if (failure === "network")
            return Promise.reject(new Error("Offline"));
          return errJson(503);
        },
      }),
    );
    renderPage();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Could not load predictions",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByLabelText("Kalos balance: 4")).toBeTruthy();
    expect(screen.getAllByRole("tab")).toHaveLength(2);
  },
);

it("shows empty states when there are no fixtures or predictions", async () => {
  stubFetch(
    predictionRoutes({
      board: () => okJson({ weeklyLimit: 10, weeks: [], fixtures: [] }),
      mine: () => okJson({ kalos: 0, predictions: [] }),
    }),
  );
  renderPage();
  expect(
    await screen.findByText(/No league fixtures are open for predictions/),
  ).toBeTruthy();
  expect(
    screen.getByText("You haven't made any predictions yet."),
  ).toBeTruthy();
  expect(screen.queryByRole("tablist")).toBeNull();
  expect(screen.getByLabelText("Kalos balance: 0")).toBeTruthy();
});
