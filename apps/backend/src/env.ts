import { config } from "dotenv";

// Loads the root .env. Variables already set (e.g. by docker compose) are not overwritten.
config({ path: new URL("../../../.env", import.meta.url), quiet: true });
