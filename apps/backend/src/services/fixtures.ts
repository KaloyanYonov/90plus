import { SUPPORTED_COMPETITION_CODES } from "../constants/football.js";
import { FIXTURE_WINDOW_DAYS } from "../constants/predictions.js";
import { responseSchema, toMatch } from "./providerMatches.js";

const API_URL = "https://api.football-data.org/v4";
const CACHE_TTL_MS = 5 * 60_000;
const IDS_PER_REQUEST = 50;
const OPEN_STATUSES = ["SCHEDULED", "TIMED"];

export type Fixture = ReturnType<typeof toMatch>;

async function requestMatches(query: URLSearchParams) {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY;
  if (!apiKey) {
    throw new Error("FOOTBALL_DATA_API_KEY must be set for predictions");
  }

  const response = await fetch(`${API_URL}/matches?${query}`, {
    headers: { "X-Auth-Token": apiKey },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(
      `football-data.org returned ${response.status} for matches`,
    );
  }
  const { matches } = responseSchema.parse(await response.json());
  return matches
    .filter((match) =>
      SUPPORTED_COMPETITION_CODES.some(
        (code) => code === match.competition.code,
      ),
    )
    .map(toMatch);
}

function loadFixtures() {
  const from = new Date();
  const to = new Date(from);
  to.setUTCDate(to.getUTCDate() + FIXTURE_WINDOW_DAYS);
  return requestMatches(
    new URLSearchParams({
      competitions: SUPPORTED_COMPETITION_CODES.join(","),
      dateFrom: from.toISOString().slice(0, 10),
      dateTo: to.toISOString().slice(0, 10),
    }),
  );
}

let cache: { expiresAt: number; data: Promise<Fixture[]> } | null = null;

export async function fetchOpenFixtures(): Promise<Fixture[]> {
  if (!cache || cache.expiresAt <= Date.now()) {
    const entry = {
      expiresAt: Date.now() + CACHE_TTL_MS,
      data: loadFixtures().catch((error: unknown) => {
        if (cache === entry) cache = null;
        throw error;
      }),
    };
    cache = entry;
  }

  const now = Date.now();
  return (await cache.data)
    .filter(
      (match) =>
        OPEN_STATUSES.includes(match.status) && Date.parse(match.utcDate) > now,
    )
    .sort((a, b) => Date.parse(a.utcDate) - Date.parse(b.utcDate));
}

const matchCache = new Map<
  number,
  { expiresAt: number; match: Fixture | undefined }
>();

export async function fetchMatchesByIds(ids: number[]): Promise<Fixture[]> {
  const now = Date.now();
  for (const [id, entry] of matchCache) {
    if (entry.expiresAt <= now) matchCache.delete(id);
  }

  const missing = ids.filter((id) => !matchCache.has(id));
  for (let index = 0; index < missing.length; index += IDS_PER_REQUEST) {
    const chunk = missing.slice(index, index + IDS_PER_REQUEST);
    const matches = await requestMatches(
      new URLSearchParams({ ids: chunk.join(",") }),
    );
    for (const id of chunk) {
      matchCache.set(id, {
        expiresAt: now + CACHE_TTL_MS,
        match: matches.find((match) => match.id === id),
      });
    }
  }

  return ids.flatMap((id) => matchCache.get(id)?.match ?? []);
}
