// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import TeamPicker from "./TeamPicker";
import type { League, Team } from "../services/teams";

afterEach(cleanup);

const leagues: League[] = [
  {
    id: 1,
    name: "Premier League",
    code: "PL",
    country: "England",
    crestUrl: null,
  },
  { id: 2, name: "La Liga", code: "PD", country: "Spain", crestUrl: null },
  { id: 3, name: "Serie A", code: "SA", country: "Italy", crestUrl: null },
  {
    id: 4,
    name: "Bundesliga",
    code: "BL1",
    country: "Germany",
    crestUrl: null,
  },
  { id: 5, name: "Ligue 1", code: "FL1", country: "France", crestUrl: null },
];

const teams: Team[] = [
  {
    id: 1,
    name: "Manchester United FC",
    shortName: "Man United",
    tla: "MUN",
    crestUrl: null,
    leagues: [{ id: 1, name: "Premier League", code: "PL", season: 2026 }],
  },
  {
    id: 2,
    name: "Liverpool FC",
    shortName: "Liverpool",
    tla: "LIV",
    crestUrl: null,
    leagues: [{ id: 1, name: "Premier League", code: "PL", season: 2026 }],
  },
  {
    id: 3,
    name: "Real Madrid CF",
    shortName: "Real Madrid",
    tla: "RMA",
    crestUrl: null,
    leagues: [{ id: 2, name: "La Liga", code: "PD", season: 2026 }],
  },
  {
    id: 4,
    name: "FC Barcelona",
    shortName: "Barcelona",
    tla: "FCB",
    crestUrl: null,
    leagues: [{ id: 2, name: "La Liga", code: "PD", season: 2026 }],
  },
  {
    id: 5,
    name: "Napoli",
    shortName: "Napoli",
    tla: "NAP",
    crestUrl: null,
    leagues: [{ id: 3, name: "Serie A", code: "SA", season: 2026 }],
  },
  {
    id: 6,
    name: "FC Bayern München",
    shortName: "Bayern",
    tla: "FCB",
    crestUrl: null,
    leagues: [{ id: 4, name: "Bundesliga", code: "BL1", season: 2026 }],
  },
  {
    id: 7,
    name: "Paris Saint-Germain FC",
    shortName: "Paris",
    tla: "PSG",
    crestUrl: null,
    leagues: [{ id: 5, name: "Ligue 1", code: "FL1", season: 2026 }],
  },
];

function renderPicker(onSelect = vi.fn(), onClose = vi.fn()) {
  render(
    <TeamPicker
      leagues={leagues}
      teams={teams}
      selectedTeamId={null}
      onSelect={onSelect}
      onClose={onClose}
    />,
  );
  return { onSelect, onClose };
}

it("starts at Premier League and cycles through the five leagues", () => {
  renderPicker();
  const leaguePicker = screen.getByLabelText("Choose league");
  const next = screen.getByRole("button", { name: "Next league" });

  expect((leaguePicker as HTMLSelectElement).value).toBe("PL");
  for (const code of ["PD", "SA", "BL1", "FL1", "PL"]) {
    fireEvent.click(next);
    expect((leaguePicker as HTMLSelectElement).value).toBe(code);
  }
});

it("stages a team and applies it on Done", () => {
  const { onSelect, onClose } = renderPicker();

  fireEvent.click(screen.getByRole("button", { name: "Real Madrid" }));
  expect(onSelect).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
  expect(
    screen
      .getByRole("button", { name: "Real Madrid" })
      .getAttribute("aria-pressed"),
  ).toBe("true");

  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(onSelect).toHaveBeenCalledWith(3);
  expect(onClose).toHaveBeenCalledOnce();
});

it("discards the staged team when closed without Done", () => {
  const { onSelect, onClose } = renderPicker();

  fireEvent.click(screen.getByRole("button", { name: "Real Madrid" }));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));

  expect(onSelect).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalledOnce();
});

it("stages no favorite team", () => {
  const { onSelect } = renderPicker();

  fireEvent.click(screen.getByRole("button", { name: "No favorite team" }));
  fireEvent.click(screen.getByRole("button", { name: "Done" }));

  expect(onSelect).toHaveBeenCalledWith(null);
});
