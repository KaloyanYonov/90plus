import { createContext } from "react";
import type { League, Team } from "../services/teams";

export interface TeamsContextValue {
  teams: Team[];
  leagues: League[];
  isLoading: boolean;
  error: string;
  reload: () => void;
}

export const TeamsContext = createContext<TeamsContextValue | null>(null);
