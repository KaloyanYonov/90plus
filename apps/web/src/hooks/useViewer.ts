import { useContext } from "react";
import { ViewerContext } from "../context/ViewerContext";

export function useViewer() {
  const viewer = useContext(ViewerContext);
  if (!viewer) {
    throw new Error("useViewer must be used inside a ViewerProvider");
  }
  return viewer;
}
