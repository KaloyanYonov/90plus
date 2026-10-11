import type { ReactNode } from "react";

function OnboardingDialog({ children }: { children: ReactNode }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Set up your profile"
      className="flex min-h-screen items-center justify-center p-4"
    >
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}

export default OnboardingDialog;
