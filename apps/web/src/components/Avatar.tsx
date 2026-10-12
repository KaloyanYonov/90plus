import { useState } from "react";

interface AvatarProps {
  name: string;
  pictureUrl: string | null;
}

function initialsFrom(name: string) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  return initials || "?";
}

function Avatar({ name, pictureUrl }: AvatarProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const label = `${name} profile picture`;

  if (pictureUrl && !hasFailed) {
    return (
      <img
        src={pictureUrl}
        alt={label}
        className="size-24 shrink-0 rounded-full border border-slate-200 object-cover"
        onError={() => setHasFailed(true)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={label}
      className="grid size-24 shrink-0 place-items-center rounded-full bg-emerald-50 text-2xl font-bold text-emerald-900"
    >
      {initialsFrom(name)}
    </div>
  );
}

export default Avatar;
