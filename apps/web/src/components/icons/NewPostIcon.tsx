interface IconProps {
  className?: string;
}

function NewPostIcon({ className = "h-4 w-4" }: IconProps) {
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
        d="M16.9 4.5l1.7-1.7a1.875 1.875 0 1 1 2.65 2.65L10.6 16.05a4.5 4.5 0 0 1-1.9 1.13L6 18l.8-2.7a4.5 4.5 0 0 1 1.13-1.9L16.9 4.5Zm0 0 2.65 2.65M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
      />
    </svg>
  );
}

export default NewPostIcon;
