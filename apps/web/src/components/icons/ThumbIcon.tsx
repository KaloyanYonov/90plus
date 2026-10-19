interface ThumbIconProps {
  className?: string;
  filled: boolean;
}

function ThumbIcon({ className = "h-4 w-4", filled }: ThumbIconProps) {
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

export default ThumbIcon;
