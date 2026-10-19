interface IconProps {
  className?: string;
}

function CommentIcon({ className = "h-4 w-4" }: IconProps) {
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
        d="M8 10.5h8M8 14h5M21 12a8.5 8.5 0 0 1-12.6 7.45L3 21l1.6-4.8A8.5 8.5 0 1 1 21 12Z"
      />
    </svg>
  );
}

export default CommentIcon;
