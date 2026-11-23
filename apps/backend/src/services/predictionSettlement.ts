import { SETTLEMENT_DELAY_MS } from "../constants/predictions.js";
import {
  findDueMatchIds,
  settleMatch,
  voidMatch,
} from "../repositories/predictions.js";
import { fetchMatchesByIds } from "./fixtures.js";

const MAX_MATCHES_PER_RUN = 100;

export async function settleDuePredictions(now = new Date()) {
  const matchIds = await findDueMatchIds(
    new Date(now.getTime() - SETTLEMENT_DELAY_MS),
    MAX_MATCHES_PER_RUN,
  );
  if (matchIds.length === 0) return;

  for (const match of await fetchMatchesByIds(matchIds)) {
    const { home, away } = match.score;
    if (
      (match.status === "FINISHED" || match.status === "AWARDED") &&
      home !== null &&
      away !== null
    ) {
      await settleMatch(match.id, home, away);
    } else if (match.status === "CANCELLED") {
      await voidMatch(match.id);
    }
  }
}
