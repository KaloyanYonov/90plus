interface IconProps {
  className?: string;
}

function ShieldIcon({ className = "h-4 w-4" }: IconProps) {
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
        d="M12 3.25 4.75 6.1v5.65c0 4.2 2.95 7.6 7.25 9 4.3-1.4 7.25-4.8 7.25-9V6.1L12 3.25Z"
      />
    </svg>
  );
}

export default ShieldIcon;
