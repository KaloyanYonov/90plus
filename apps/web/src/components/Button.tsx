import type { ComponentProps, ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import GloveIcon from "./icons/GloveIcon";

type ButtonVariant =
  "primary" | "secondary" | "nav" | "tab" | "ghost" | "danger" | "destructive";
type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";

const BASE =
  "inline-flex cursor-pointer items-center justify-center gap-2 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/25 not-disabled:hover:bg-brand-500",
  secondary:
    "rounded-full border border-line bg-midnight-soft/60 text-ink not-disabled:hover:border-brand-500/50 not-disabled:hover:bg-midnight-soft aria-pressed:border-brand-500 aria-pressed:bg-brand-600 aria-pressed:text-white aria-pressed:not-disabled:hover:bg-brand-500",
  nav: "rounded-xl text-ink-soft not-disabled:hover:bg-midnight-soft not-disabled:hover:text-ink aria-[current=page]:bg-brand-500/15 aria-[current=page]:text-brand-200",
  tab: "rounded-xl px-4 py-2.5 text-sm text-ink-soft not-disabled:hover:text-ink aria-selected:bg-midnight-soft aria-selected:text-ink aria-selected:shadow-sm aria-selected:ring-1 aria-selected:ring-line",
  ghost: "rounded-full text-ink-soft not-disabled:hover:bg-midnight-soft",
  danger: "rounded-full text-red-400 not-disabled:hover:bg-red-400/15",
  destructive:
    "rounded-full bg-red-500 text-white shadow-lg shadow-red-600/25 not-disabled:hover:bg-red-400 focus-visible:outline-red-400",
};

const SIZES: Record<ButtonSize, string> = {
  xs: "px-2 py-1 text-xs",
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-base",
  icon: "size-10 shrink-0",
};

type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  turf?: boolean;
  glove?: boolean;
  className?: string;
  children?: ReactNode;
} & (
  | ({ to?: undefined } & Omit<ComponentProps<"button">, "className">)
  | ({ to: LinkProps["to"] } & Omit<LinkProps, "className">)
);

function Button({
  variant = "secondary",
  size = "md",
  turf = variant === "primary",
  glove = variant === "secondary",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const classes = `${BASE} ${VARIANTS[variant]} ${
    variant === "tab" ? "" : SIZES[size]
  } ${turf ? "btn-turf" : ""} ${glove ? "btn-glove" : ""} ${className}`;

  const content =
    turf || glove ? (
      <>
        {turf && (
          <span aria-hidden="true" className="btn-turf-field">
            <span className="btn-turf-ball" />
          </span>
        )}
        {glove && <GloveIcon className="btn-glove-hand" />}
        <span className="relative inline-flex items-center gap-2">
          {children}
        </span>
      </>
    ) : (
      children
    );

  if (props.to !== undefined) {
    return (
      <Link {...(props as LinkProps)} className={classes}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      {...(props as ComponentProps<"button">)}
      className={classes}
    >
      {content}
    </button>
  );
}

export default Button;
