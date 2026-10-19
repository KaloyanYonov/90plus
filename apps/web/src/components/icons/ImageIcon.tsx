interface IconProps {
  className?: string;
}

function ImageIcon({ className = "h-4 w-4" }: IconProps) {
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
        d="M3 16.5 8.4 11a1.8 1.8 0 0 1 2.5 0l4.3 4.3m-1.6-1.6 1.9-1.9a1.8 1.8 0 0 1 2.5 0L21 14.2M5.25 20h13.5A2.25 2.25 0 0 0 21 17.75V6.25A2.25 2.25 0 0 0 18.75 4H5.25A2.25 2.25 0 0 0 3 6.25v11.5A2.25 2.25 0 0 0 5.25 20Zm9.5-10.75h.01v.01h-.01v-.01Z"
      />
    </svg>
  );
}

export default ImageIcon;
