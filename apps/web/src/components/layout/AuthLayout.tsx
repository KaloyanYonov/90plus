import type { ReactNode } from "react";
import { Link } from "react-router";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}

function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-10 inline-block font-display text-3xl font-bold tracking-tight"
        >
          90<span className="text-brand-gradient">+</span>
        </Link>

        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-2 text-ink-soft">{subtitle}</p>

        <div className="mt-8 rounded-2xl border border-line bg-raised/80 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
          {children}
        </div>

        <p className="mt-6 text-center text-sm text-ink-soft">{footer}</p>
      </div>
    </main>
  );
}

export default AuthLayout;
