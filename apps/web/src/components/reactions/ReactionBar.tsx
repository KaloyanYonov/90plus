import { useState } from "react";
import ReactorsModal from "./ReactorsModal";
import { useReaction } from "../../hooks/useReaction";
import {
  REACTION_TYPES,
  type ReactionTarget,
  type ReactionType,
  type Reactions,
} from "../../services/reactions";

interface ReactionBarProps {
  disabled?: boolean;
  target: ReactionTarget;
  id: number;
  reactions: Reactions;
  size?: "sm" | "md";
  onChange: (reactions: Reactions) => void;
}

const LABELS: Record<ReactionType, { on: string; off: string }> = {
  like: { on: "Remove like", off: "Like" },
  dislike: { on: "Remove dislike", off: "Dislike" },
};

const COUNT_LABELS: Record<ReactionType, string> = {
  like: "Show who liked this",
  dislike: "Show who disliked this",
};

function ReactionBar({
  disabled = false,
  target,
  id,
  reactions,
  size = "md",
  onChange,
}: ReactionBarProps) {
  const { toggle, error } = useReaction({ target, id, reactions, onChange });
  const [showing, setShowing] = useState<ReactionType | null>(null);
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <div className="flex items-center gap-1">
      {REACTION_TYPES.map((type) => {
        const active = reactions.viewerReaction === type;
        const count = reactions.counts[type];
        return (
          <span key={type} className="flex items-center">
            <button
              type="button"
              disabled={disabled}
              aria-pressed={active}
              aria-label={active ? LABELS[type].on : LABELS[type].off}
              onClick={() => void toggle(type)}
              className={`rounded-full px-2 py-1 ${
                active
                  ? "bg-midnight-soft text-ink-soft"
                  : "text-ink-soft hover:bg-midnight-soft"
              }`}
            >
              <ThumbIcon
                className={`${iconClass} ${type === "dislike" ? "rotate-180" : ""} ${
                  active
                    ? type === "dislike"
                      ? "fill-red-400"
                      : "fill-brand-400"
                    : ""
                }`}
                filled={active}
              />
            </button>
            <button
              type="button"
              aria-label={COUNT_LABELS[type]}
              disabled={count === 0}
              onClick={() => setShowing(type)}
              className={`rounded-full px-1 py-1 enabled:hover:underline ${
                active ? "text-brand-400" : "text-ink-soft"
              }`}
            >
              {count}
            </button>
          </span>
        );
      })}

      {error && (
        <span role="alert" className="text-xs text-red-400">
          {error}
        </span>
      )}

      {showing && (
        <ReactorsModal
          key={showing}
          target={target}
          id={id}
          type={showing}
          onClose={() => setShowing(null)}
        />
      )}
    </div>
  );
}

function ThumbIcon({
  className,
  filled,
}: {
  className: string;
  filled: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 10v10H4a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3Zm0 0 4.5-7a2.5 2.5 0 0 1 2.4 3.2L13 10h5.3a2 2 0 0 1 2 2.5l-1.6 6A2 2 0 0 1 16.7 20H7"
      />
    </svg>
  );
}

export default ReactionBar;
