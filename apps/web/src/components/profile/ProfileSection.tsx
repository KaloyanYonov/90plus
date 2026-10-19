import type { ReactNode } from "react";

interface ProfileSectionProps {
  title: string;
  children: ReactNode;
}

function ProfileSection({ title, children }: ProfileSectionProps) {
  return (
    <section aria-label={title} className="mt-8 border-t border-line pt-6">
      <h2 className="text-sm font-semibold tracking-wide text-ink-soft uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default ProfileSection;
