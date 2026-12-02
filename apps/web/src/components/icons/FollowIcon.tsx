interface FollowIconProps {
  following: boolean;
  className?: string;
}

function FollowIcon({ following, className = "size-5" }: FollowIconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <circle cx="15.5" cy="7" r="4" fill="currentColor" />
      <path d="M8 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2z" fill="currentColor" />
      <path
        d={following ? "m1.5 11 2 2 4-4" : "M1 11h6M4 8v6"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap={following ? "round" : "square"}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default FollowIcon;
