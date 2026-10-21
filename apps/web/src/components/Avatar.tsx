import { useState } from "react";

interface AvatarProps {
  name: string;
  pictureUrl: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZES = {
  xs: "size-8 text-xs",
  sm: "size-10 text-sm",
  md: "size-16 text-lg",
  lg: "size-24 text-2xl",
  xl: "size-28 text-3xl sm:size-36 sm:text-4xl",
};

function initialsFrom(name: string) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  return initials || "?";
}

function Avatar({
  name,
  pictureUrl,
  size = "lg",
  className = "",
}: AvatarProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const label = `${name} profile picture`;

  if (pictureUrl && !hasFailed) {
    return (
      <img
        src={pictureUrl}
        alt={label}
        className={`${SIZES[size]} shrink-0 rounded-full border border-line object-cover ${className}`}
        onError={() => setHasFailed(true)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={label}
      className={`${SIZES[size]} grid shrink-0 place-items-center rounded-full bg-linear-to-br from-brand-700 to-brand-900 font-display font-bold text-brand-100 ${className}`}
    >
      {initialsFrom(name)}
    </div>
  );
}

export default Avatar;
