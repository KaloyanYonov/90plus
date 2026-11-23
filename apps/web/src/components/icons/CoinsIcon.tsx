interface IconProps {
  className?: string;
}

function CoinsIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
    >
      <ellipse cx="9" cy="6.5" rx="5.75" ry="2.75" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.25 6.5v4c0 1.52 2.57 2.75 5.75 2.75.6 0 1.18-.04 1.72-.12M14.75 6.5v3M3.25 10.5v4c0 1.52 2.57 2.75 5.75 2.75.6 0 1.18-.04 1.72-.12"
      />
      <ellipse cx="16" cy="13.5" rx="4.75" ry="2.25" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.25 13.5v4c0 1.24 2.13 2.25 4.75 2.25s4.75-1.01 4.75-2.25v-4"
      />
    </svg>
  );
}

export default CoinsIcon;
