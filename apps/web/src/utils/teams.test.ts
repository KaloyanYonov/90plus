import { describe, expect, it } from "vitest";
import { filterTeams } from "./teams";
import { arsenal, realMadrid, teams } from "../test/fixtures";

describe("filterTeams", () => {
  it("suggests nothing until something is typed", () => {
    expect(filterTeams(teams, "")).toEqual([]);
    expect(filterTeams(teams, "   ")).toEqual([]);
  });

  it("matches the name, short name or three letter code", () => {
    expect(filterTeams(teams, "  REAL ")).toEqual([realMadrid]);
    expect(filterTeams(teams, "ars")).toEqual([arsenal]);
  });

  it("matches every team in a league typed by name", () => {
    expect(filterTeams(teams, "la liga")).toEqual([realMadrid]);
    expect(filterTeams(teams, "premier")).toEqual([arsenal]);
  });

  it("returns nothing when no team matches", () => {
    expect(filterTeams(teams, "chelsea")).toEqual([]);
  });
});
