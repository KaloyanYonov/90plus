// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import TeamsPage from "./TeamsPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("TeamsPage", () => {
  it("loads the catalog and filters teams by league and search", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          leagues: [
            {
              id: 1,
              name: "Premier League",
              code: "PL",
              country: "England",
              crestUrl: null,
            },
            {
              id: 2,
              name: "La Liga",
              code: "PD",
              country: "Spain",
              crestUrl: null,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          teams: [
            {
              id: 10,
              name: "Arsenal FC",
              shortName: "Arsenal",
              tla: "ARS",
              crestUrl: null,
              leagues: [
                { id: 1, name: "Premier League", code: "PL", season: 2026 },
              ],
            },
            {
              id: 11,
              name: "FC Barcelona",
              shortName: "Barcelona",
              tla: "FCB",
              crestUrl: null,
              leagues: [{ id: 2, name: "La Liga", code: "PD", season: 2026 }],
            },
          ],
        }),
      });
    vi.stubGlobal("fetch", fetch);

    render(
      <MemoryRouter>
        <TeamsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Arsenal FC")).toBeTruthy();
    expect(screen.getByText("FC Barcelona")).toBeTruthy();
    expect(fetch).toHaveBeenNthCalledWith(1, "http://localhost:4000/leagues");
    expect(fetch).toHaveBeenNthCalledWith(2, "http://localhost:4000/teams");

    fireEvent.change(screen.getByLabelText("League"), {
      target: { value: "PD" },
    });
    expect(screen.queryByText("Arsenal FC")).toBeNull();
    expect(screen.getByText("FC Barcelona")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Search teams"), {
      target: { value: "barcelona" },
    });
    expect(screen.getByText("FC Barcelona")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Search teams"), {
      target: { value: "ars" },
    });
    await waitFor(() => {
      expect(screen.getByText("No teams match those filters.")).toBeTruthy();
    });
  });

  it("retries loading the catalog when the backend becomes available", async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network unavailable"))
      .mockRejectedValueOnce(new Error("Network unavailable"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ leagues: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ teams: [] }),
      });
    vi.stubGlobal("fetch", fetch);

    render(
      <MemoryRouter>
        <TeamsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No teams are available yet.")).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(4);
  });
});
