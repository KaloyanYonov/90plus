interface FollowIconProps {
  following: boolean;
  className?: string;
}

function FollowIcon({ following, className = "size-5" }: FollowIconProps) {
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
      <circle cx="9" cy="7" r="4" />
      <path d="M3 21v-2a6 6 0 0 1 12 0v2" />
      <path d={following ? "m16 9 6 6m0-6-6 6" : "M16 12h6m-3-3v6"} />
    </svg>
  );
}

export default FollowIcon;
