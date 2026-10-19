interface IconProps {
  className?: string;
}

function FeedIcon({ className = "h-4 w-4" }: IconProps) {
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
        d="m3 10.5 9-7.5 9 7.5M5.25 8.75v10.5a.75.75 0 0 0 .75.75h3.75v-6h4.5v6H18a.75.75 0 0 0 .75-.75V8.75"
      />
    </svg>
  );
}

export default FeedIcon;
