interface IconProps {
  className?: string;
}

function SearchIcon({ className = "h-4 w-4" }: IconProps) {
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
        d="M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.76 4.24L20 20"
      />
    </svg>
  );
}

export default SearchIcon;
