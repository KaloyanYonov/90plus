import { createContext } from "react";
import type { UserProfile } from "../services/users";

export interface ViewerContextValue {
  id: number | null;
  profile: UserProfile | null;
}

export const ViewerContext = createContext<ViewerContextValue | null>(null);
