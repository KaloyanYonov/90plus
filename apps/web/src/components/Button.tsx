import type { ComponentProps, ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import GloveIcon from "./icons/GloveIcon";

type ButtonVariant =
  "primary" | "secondary" | "nav" | "tab" | "ghost" | "danger";
type ButtonSize = "xs" | "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pitch-400 disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "rounded-full bg-pitch-500 text-midnight not-disabled:hover:bg-pitch-400",
  secondary:
    "rounded-full border border-line bg-raised text-ink not-disabled:hover:bg-midnight-soft aria-pressed:border-pitch-500 aria-pressed:bg-pitch-500 aria-pressed:text-midnight aria-pressed:not-disabled:hover:border-pitch-400 aria-pressed:not-disabled:hover:bg-pitch-400",
  nav: "rounded-lg text-ink-soft not-disabled:hover:bg-midnight-soft not-disabled:hover:text-ink aria-[current=page]:bg-pitch-500 aria-[current=page]:text-midnight",
  tab: "relative px-4 py-4 text-ink-soft not-disabled:hover:bg-midnight-soft aria-selected:font-bold aria-selected:text-ink after:absolute after:bottom-0 after:h-1 after:w-14 after:rounded-full after:content-[''] aria-selected:after:bg-pitch-500",
  ghost: "rounded-full text-ink-soft not-disabled:hover:bg-midnight-soft",
  danger: "rounded-full text-red-400 not-disabled:hover:bg-red-400/15",
};

const SIZES: Record<ButtonSize, string> = {
  xs: "px-2 py-1 text-xs",
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-base",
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
