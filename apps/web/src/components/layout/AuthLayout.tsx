import type { ReactNode } from "react";
import { Link } from "react-router";

interface AuthLayoutProps {
  title: string;
  footer: ReactNode;
  children: ReactNode;
}

function AuthLayout({ title, footer, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-4 inline-block font-display text-5xl font-bold tracking-tight"
        >
          90<span className="text-brand-gradient text-4xl">+</span>
        </Link>

        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>

        <div className="mt-8 rounded-2xl border border-line bg-raised/80 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
          {children}
        </div>

        <p className="mt-6 text-center text-sm text-ink-soft">{footer}</p>
      </div>
    </main>
  );
}

export default AuthLayout;
