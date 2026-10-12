import { describe, expect, it } from "vitest";
import { favoriteTeamLabel, profileBio, profileDisplayName } from "./profile";

describe("profileDisplayName", () => {
  it.each([
    { firstName: "Alex", lastName: "Smith", expected: "Alex Smith" },
    { firstName: "Alex", lastName: null, expected: "Alex" },
    { firstName: null, lastName: "Smith", expected: "Smith" },
    { firstName: null, lastName: null, expected: "No Name #7" },
  ])(
    "names $firstName $lastName as $expected",
    ({ firstName, lastName, expected }) => {
      expect(profileDisplayName({ id: 7, firstName, lastName })).toBe(expected);
    },
  );
});

describe("profileBio", () => {
  it("uses the bio when there is one", () => {
    expect(profileBio({ bio: "Gooner since 2004." })).toBe(
      "Gooner since 2004.",
    );
  });

  it.each([null, "", "   "])("falls back for %j", (bio) => {
    expect(profileBio({ bio })).toBe("This user doesn't have a bio yet.");
  });
});

describe("favoriteTeamLabel", () => {
  it("uses the team name when one is picked", () => {
    expect(
      favoriteTeamLabel({
        favoriteTeam: {
          id: 10,
          name: "Arsenal FC",
          shortName: "Arsenal",
          tla: "ARS",
          crestUrl: null,
        },
      }),
    ).toBe("Arsenal FC");
  });

  it("falls back to Neutral when no team is picked", () => {
    expect(favoriteTeamLabel({ favoriteTeam: null })).toBe("Neutral");
  });
});
