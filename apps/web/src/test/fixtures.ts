import { vi } from "vitest";
import type { League, Team } from "../services/teams";
import type { CurrentUser, ProfileTeam, UserProfile } from "../services/users";

export const premierLeague: League = {
  id: 1,
  name: "Premier League",
  code: "PL",
  country: "England",
  crestUrl: null,
};

export const laLiga: League = {
  id: 2,
  name: "La Liga",
  code: "PD",
  country: "Spain",
  crestUrl: null,
};

export const leagues = [premierLeague, laLiga];

export const arsenal: Team = {
  id: 10,
  name: "Arsenal FC",
  shortName: "Arsenal",
  tla: "ARS",
  crestUrl: "https://example.com/arsenal.png",
  leagues: [{ id: 1, name: "Premier League", code: "PL", season: 2026 }],
};

export const realMadrid: Team = {
  id: 13,
  name: "Real Madrid CF",
  shortName: "Real Madrid",
  tla: "RMA",
  crestUrl: null,
  leagues: [{ id: 2, name: "La Liga", code: "PD", season: 2026 }],
};

export const teams = [arsenal, realMadrid];

export function profileTeam(team: Team): ProfileTeam {
  const { id, name, shortName, tla, crestUrl } = team;
  return { id, name, shortName, tla, crestUrl };
}

export const viewer: CurrentUser = {
  id: 7,
  email: "viewer@example.com",
  username: "kalo",
};

export const profile: UserProfile = {
  id: viewer.id,
  username: viewer.username,
  firstName: "Alex",
  lastName: "Smith",
  bio: "Gooner since 2004.",
  profilePictureUrl: "https://example.com/alex.png",
  favoriteTeam: profileTeam(arsenal),
};

export function okJson(body: unknown) {
  return Promise.resolve({ ok: true, status: 200, json: async () => body });
}

type FetchRoute = (
  url: string,
  init?: RequestInit,
) => ReturnType<typeof okJson> | null;

export const catalogRoute: FetchRoute = (url) => {
  if (url.endsWith("/leagues")) return okJson({ leagues });
  if (url.endsWith("/teams")) return okJson({ teams });
  return null;
};

export const viewerRoute: FetchRoute = (url) => {
  if (url.endsWith("/me")) return okJson({ user: viewer });
  return null;
};

export function stubFetch(...routes: FetchRoute[]) {
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    for (const route of routes) {
      const response = route(url, init);
      if (response) return response;
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
