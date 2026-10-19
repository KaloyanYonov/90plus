import { createContext } from "react";
import type { Post } from "../services/posts";

export type PublishListener = (post: Post) => void;

export interface ComposerContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  publish: PublishListener;
  onPublish: (listener: PublishListener) => () => void;
}

export const ComposerContext = createContext<ComposerContextValue | null>(null);
