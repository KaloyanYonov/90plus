interface IconProps {
  className?: string;
}

function TrophyIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7.5 4.5h9v4.25a4.5 4.5 0 0 1-9 0V4.5ZM7.5 6.5H4.75v1.25A3 3 0 0 0 7.75 10.75M16.5 6.5h2.75v1.25a3 3 0 0 1-3 3M12 13.25v3.25M8.75 19.5h6.5M9.75 16.5h4.5l.5 3h-5.5l.5-3Z"
      />
    </svg>
  );
}

export default TrophyIcon;
