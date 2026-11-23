import type { ReactNode } from "react";

const SHAPES: Record<string, ReactNode> = {
  whistle: (
    <>
      <circle cx="9" cy="14.5" r="5" />
      <path d="M12.5 11 20.25 7.5v3.75l-5.5 1.75M9 14.5h.01" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="0.75" />
    </>
  ),
  star: (
    <path d="m12 3.5 2.6 5.3 5.9.85-4.25 4.15 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.65l5.9-.85L12 3.5Z" />
  ),
  shield: (
    <path d="M12 3.25 4.75 6.1v5.65c0 4.2 2.95 7.6 7.25 9 4.3-1.4 7.25-4.8 7.25-9V6.1L12 3.25ZM9 12l2 2 4-4" />
  ),
  coins: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 9.75v4.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M9 14.5l2 2 4-4" />
    </>
  ),
  flame: (
    <path d="M12 3c.6 3.2-3 4.9-3 8.25a3 3 0 0 0 6 0c0-1.1-.5-2.1-.5-2.1 2.2 1.2 3.75 3.6 3.75 6.1a6.25 6.25 0 0 1-12.5 0C5.75 9.75 12 7.75 12 3Z" />
  ),
  crown: <path d="M4 18h16M5 18 4 8.5l4.5 3.5L12 6l3.5 6L20 8.5 19 18" />,
  lock: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  medal: (
    <>
      <circle cx="12" cy="15" r="5.25" />
      <path d="M8.5 3.5h2.75l1.75 5.75M15.5 3.5h-2.75M15.5 3.5 13.75 9.5M12 13v4" />
    </>
  ),
};

interface BadgeIconProps {
  name: string;
  className?: string;
}

function BadgeIcon({ name, className = "h-4 w-4" }: BadgeIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {SHAPES[name] ?? SHAPES.medal}
    </svg>
  );
}

export default BadgeIcon;
