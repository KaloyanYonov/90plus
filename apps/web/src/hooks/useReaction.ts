import { useCallback, useState } from "react";
import {
  applyReaction,
  clearReaction,
  setReaction,
  type ReactionTarget,
  type ReactionType,
  type Reactions,
} from "../services/reactions";

interface UseReactionOptions {
  target: ReactionTarget;
  id: number;
  reactions: Reactions;
  onChange: (reactions: Reactions) => void;
}

const latestRequests = new Map<string, number>();

export function useReaction({
  target,
  id,
  reactions,
  onChange,
}: UseReactionOptions) {
  const [error, setError] = useState("");

  const toggle = useCallback(
    (type: ReactionType) => {
      const next = reactions.viewerReaction === type ? null : type;
      const previous = reactions;
      const key = `${target}:${id}`;
      const request = (latestRequests.get(key) ?? 0) + 1;
      latestRequests.set(key, request);

      setError("");
      onChange(applyReaction(reactions, next));

      const pending =
        next === null
          ? clearReaction(target, id)
          : setReaction(target, id, next);

      return pending
        .then((confirmed) => {
          if (latestRequests.get(key) !== request) return;
          onChange(confirmed);
        })
        .catch((cause: Error) => {
          if (latestRequests.get(key) !== request) return;
          onChange(previous);
          setError(cause.message);
        });
    },
    [id, onChange, reactions, target],
  );

  return { toggle, error };
}
