import { createContext } from "react";
import type { UserProfile } from "../services/users";

export interface ViewerContextValue {
  id: number | null;
  profile: UserProfile | null;
  refresh: () => Promise<void>;
}

export const ViewerContext = createContext<ViewerContextValue | null>(null);
