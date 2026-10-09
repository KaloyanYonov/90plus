import "../env.js";
import { db } from "../db.js";
import { syncFootballData } from "../services/footballData.js";

try {
  const result = await syncFootballData();
  console.log(`Synced ${result.teams} teams across ${result.leagues} leagues`);
} catch (error) {
  console.error("Failed to sync Teams from football-data.org", error);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
