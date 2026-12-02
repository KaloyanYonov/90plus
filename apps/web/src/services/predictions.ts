import type { MatchTeam, TeamMatch } from "./teams";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export interface PredictionScore {
  home: number;
  away: number;
}

export interface PredictionFixture extends TeamMatch {
  prediction: PredictionScore | null;
}

export interface PredictionWeek {
  start: string;
  used: number;
}

export interface PredictionFixtures {
  weeklyLimit: number;
  week: PredictionWeek | null;
  fixtures: PredictionFixture[];
}

export interface Prediction {
  matchId: number;
  competition: { code: string; name: string };
  kickoffAt: string;
  homeTeam: MatchTeam & { id: number };
  awayTeam: MatchTeam & { id: number };
  predicted: PredictionScore;
  result: PredictionScore | null;
  points: number | null;
  status: "pending" | "settled" | "void";
}

export interface MyPredictions {
  kalos: number;
  predictions: Prediction[];
}

export async function fetchPredictionFixtures(): Promise<PredictionFixtures> {
  const response = await fetch(`${API_URL}/predictions/fixtures`, {
    credentials: "include",
  });
  if (!response.ok) throw new Error("Could not load fixtures");
  return await response.json();
}

export async function fetchMyPredictions(): Promise<MyPredictions> {
  const response = await fetch(`${API_URL}/me/predictions`, {
    credentials: "include",
  });
  if (!response.ok) throw new Error("Could not load your predictions");
  return await response.json();
}

export interface PredictionHistoryPage {
  predictions: Prediction[];
  nextCursor: string | null;
}

export async function fetchPredictionHistory(
  cursor: string | null,
): Promise<PredictionHistoryPage> {
  const url = new URL(`${API_URL}/me/predictions/history`);
  if (cursor) url.searchParams.set("cursor", cursor);
  const response = await fetch(url.toString(), { credentials: "include" });
  if (!response.ok) throw new Error("Could not load your finished predictions");
  return await response.json();
}

export async function savePrediction(
  matchId: number,
  score: PredictionScore,
): Promise<Prediction> {
  const response = await fetch(`${API_URL}/predictions/${matchId}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(score),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not save your prediction");
  }
  return (await response.json()).prediction;
}

export async function deletePrediction(matchId: number): Promise<void> {
  const response = await fetch(`${API_URL}/predictions/${matchId}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? "Could not remove your prediction");
  }
}
