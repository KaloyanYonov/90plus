interface IconProps {
  className?: string;
}

function TrashIcon({ className = "h-4 w-4" }: IconProps) {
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
        d="M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5"
      />
    </svg>
  );
}

export default TrashIcon;
