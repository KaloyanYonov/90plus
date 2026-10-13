import { describe, expect, it } from "vitest";
import { filterTeams } from "./teams";
import { arsenal, realMadrid, teams } from "../test/fixtures";

describe("filterTeams", () => {
  it("returns every team when there are no filters", () => {
    expect(filterTeams(teams, "", "")).toEqual(teams);
  });

  it("matches the name, short name or three letter code", () => {
    expect(filterTeams(teams, "  REAL ", "")).toEqual([realMadrid]);
    expect(filterTeams(teams, "ars", "")).toEqual([arsenal]);
  });

  it("matches every team in a league typed by name", () => {
    expect(filterTeams(teams, "la liga", "")).toEqual([realMadrid]);
    expect(filterTeams(teams, "premier", "")).toEqual([arsenal]);
  });

  it("keeps only teams playing in the selected league", () => {
    expect(filterTeams(teams, "", "PD")).toEqual([realMadrid]);
    expect(filterTeams(teams, "arsenal", "PD")).toEqual([]);
  });
});
