import type { ReactNode } from "react";

interface ProfileSectionProps {
  title: string;
  children: ReactNode;
}

function ProfileSection({ title, children }: ProfileSectionProps) {
  return (
    <section
      aria-label={title}
      className="rounded-2xl border border-line bg-raised p-5 sm:p-6"
    >
      <h2 className="text-xs font-semibold tracking-wider text-ink-faint uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default ProfileSection;
