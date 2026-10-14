import { useContext } from "react";
import { TeamsContext } from "../context/TeamsContext";

export function useTeams() {
  const catalog = useContext(TeamsContext);
  if (!catalog) {
    throw new Error("useTeams must be used inside a TeamsProvider");
  }
  return catalog;
}
