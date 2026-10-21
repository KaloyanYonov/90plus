import { useId, type ComponentProps, type ReactNode } from "react";

type TextFieldProps = {
  label: string;
  error?: string;
  showCount?: boolean;
  hideLabel?: boolean;
  bare?: boolean;
  icon?: ReactNode;
} & (
  | ({ multiline?: false } & Omit<ComponentProps<"input">, "id" | "className">)
  | ({ multiline: true } & Omit<ComponentProps<"textarea">, "id" | "className">)
);

function TextField({
  label,
  error,
  showCount,
  hideLabel,
  bare,
  icon,
  multiline,
  ...controlProps
}: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const sharedProps = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    className: bare
      ? "bg-transparent py-1 text-xl text-ink placeholder:text-ink-faint focus:outline-none"
      : `rounded-xl border bg-midnight px-4 py-2.5 text-ink transition placeholder:text-ink-faint focus:ring-4 focus:outline-none disabled:opacity-60 ${
          icon ? "pl-11" : ""
        } ${
          error
            ? "border-red-500/70 focus:border-red-400 focus:ring-red-500/15"
            : "border-line hover:border-ink-faint/60 focus:border-brand-500 focus:ring-brand-500/20"
        }`,
  };
  const count =
    showCount && controlProps.maxLength !== undefined
      ? `${String(controlProps.value ?? "").length}/${controlProps.maxLength}`
      : null;

  const control = multiline ? (
    <textarea
      rows={4}
      {...(controlProps as ComponentProps<"textarea">)}
      {...sharedProps}
      className={`${sharedProps.className} ${bare ? "resize-none" : "resize-y"}`}
    />
  ) : (
    <input {...(controlProps as ComponentProps<"input">)} {...sharedProps} />
  );

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className={hideLabel ? "sr-only" : "text-sm font-medium text-ink-soft"}
      >
        {label}
      </label>
      {icon ? (
        <div className="relative flex flex-col">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-faint"
          >
            {icon}
          </span>
          {control}
        </div>
      ) : (
        control
      )}
      {(error || count) && (
        <div className="flex justify-between gap-3 text-xs">
          <span
            id={errorId}
            role={error ? "alert" : undefined}
            className="text-red-400"
          >
            {error}
          </span>
          {count && <span className="ml-auto text-ink-soft">{count}</span>}
        </div>
      )}
    </div>
  );
}

export default TextField;
