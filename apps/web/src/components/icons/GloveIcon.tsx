interface IconProps {
  className?: string;
}

function GloveIcon({ className = "h-4 w-4" }: IconProps) {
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
        d="M6.8 20.4v-6.6c0-3.8 2.2-6.6 5.2-6.6s5.2 2.8 5.2 6.6v6.6a.9.9 0 0 1-.9.9H7.7a.9.9 0 0 1-.9-.9Z"
      />
      <path
        strokeLinecap="round"
        d="M6.8 13.4c-1.4-.8-3 .1-3 1.7 0 1.2.8 2 3 2.8"
      />
      <path
        strokeLinecap="round"
        d="M9.4 8.4v4.4M12 7.4v5.4M14.6 8.4v4.4M7 17.4h10"
      />
    </svg>
  );
}

export default GloveIcon;
