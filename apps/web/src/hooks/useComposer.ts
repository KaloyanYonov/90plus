import { useContext } from "react";
import { ComposerContext } from "../context/ComposerContext";

export function useComposer() {
  const composer = useContext(ComposerContext);
  if (!composer) {
    throw new Error("useComposer must be used inside a ComposerProvider");
  }
  return composer;
}
