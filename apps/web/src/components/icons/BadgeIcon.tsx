import type { ReactNode } from "react";

const SHAPES: Record<string, ReactNode> = {
  whistle: (
    <>
      <circle cx="9" cy="14.5" r="5" />
      <path d="M12.5 11 20.25 7.5v3.75l-5.5 1.75M9 14.5h.01" />
    </>
  ),
  boot: (
    <path d="M3.5 16.5V9.25a1 1 0 0 1 1-1h3.75l1.5 2.5 3.75 1.25 5.25.9a2.75 2.75 0 0 1 2.25 2.7v.9a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1ZM6.5 17.5v2M11 17.5v2M16 17.5v2M9.25 12l1.25-1.25M12 12.75l1-1" />
  ),
  shield: (
    <path d="M12 3.25 4.75 6.1v5.65c0 4.2 2.95 7.6 7.25 9 4.3-1.4 7.25-4.8 7.25-9V6.1L12 3.25ZM9 12l2 2 4-4" />
  ),
  ball: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <path d="m12 8.5 3.3 2.4-1.25 3.85h-4.1L8.7 10.9 12 8.5ZM12 8.5V3.75M15.3 10.9l4.45-1.45M14.05 14.75l2.75 3.8M9.95 14.75l-2.75 3.8M8.7 10.9 4.25 9.45" />
    </>
  ),
  armband: (
    <>
      <rect x="3.5" y="7.75" width="17" height="8.5" rx="2" />
      <path d="M14 10.25a2.25 2.25 0 1 0 0 3.5" />
    </>
  ),
  glove: (
    <path d="M6.8 20.4v-6.6c0-3.8 2.2-6.6 5.2-6.6s5.2 2.8 5.2 6.6v6.6a.9.9 0 0 1-.9.9H7.7a.9.9 0 0 1-.9-.9ZM6.8 13.4c-1.4-.8-3 .1-3 1.7 0 1.2.8 2 3 2.8M9.4 8.4v4.4M12 7.4v5.4M14.6 8.4v4.4M7 17.4h10" />
  ),
  trophy: (
    <path d="M7.5 4.5h9v4.25a4.5 4.5 0 0 1-9 0V4.5ZM7.5 6.5H4.75v1.25A3 3 0 0 0 7.75 10.75M16.5 6.5h2.75v1.25a3 3 0 0 1-3 3M12 13.25v3.25M8.75 19.5h6.5M9.75 16.5h4.5l.5 3h-5.5l.5-3Z" />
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
