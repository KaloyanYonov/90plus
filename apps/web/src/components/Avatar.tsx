import { useState } from "react";

interface AvatarProps {
  name: string;
  pictureUrl: string | null;
  size?: "xs" | "sm" | "lg";
}

const SIZES = {
  xs: "size-8 text-xs",
  sm: "size-10 text-sm",
  lg: "size-24 text-2xl",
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

function Avatar({ name, pictureUrl, size = "lg" }: AvatarProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const label = `${name} profile picture`;

  if (pictureUrl && !hasFailed) {
    return (
      <img
        src={pictureUrl}
        alt={label}
        className={`${SIZES[size]} shrink-0 rounded-full border border-slate-200 object-cover`}
        onError={() => setHasFailed(true)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={label}
      className={`${SIZES[size]} grid shrink-0 place-items-center rounded-full bg-emerald-50 font-bold text-emerald-900`}
    >
      {initialsFrom(name)}
    </div>
  );
}

export default Avatar;
