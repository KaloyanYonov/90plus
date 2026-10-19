import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ComposerContext, type PublishListener } from "./ComposerContext";
import CreatePostModal from "../components/posts/CreatePostModal";
import type { Post } from "../services/posts";

function ComposerProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const listeners = useRef(new Set<PublishListener>());

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const onPublish = useCallback((listener: PublishListener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  const publish = useCallback(
    (post: Post) => {
      setIsOpen(false);
      if (listeners.current.size === 0) {
        void navigate(`/posts/${post.id}`);
        return;
      }
      for (const listener of [...listeners.current]) listener(post);
    },
    [navigate],
  );

  const value = useMemo(
    () => ({ isOpen, open, close, publish, onPublish }),
    [isOpen, open, close, publish, onPublish],
  );

  return (
    <ComposerContext.Provider value={value}>
      {children}
      {isOpen && <CreatePostModal onClose={close} onPublish={publish} />}
    </ComposerContext.Provider>
  );
}

export default ComposerProvider;
