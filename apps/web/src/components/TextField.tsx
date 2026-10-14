import { useId, type ComponentProps } from "react";

type TextFieldProps = {
  label: string;
  error?: string;
  showCount?: boolean;
} & (
  | ({ multiline?: false } & Omit<ComponentProps<"input">, "id" | "className">)
  | ({ multiline: true } & Omit<ComponentProps<"textarea">, "id" | "className">)
);

function TextField({
  label,
  error,
  showCount,
  multiline,
  ...controlProps
}: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const sharedProps = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    className: `rounded border bg-white px-3 py-2 ${
      error ? "border-red-600" : "border-slate-300"
    }`,
  };
  const count =
    showCount && controlProps.maxLength !== undefined
      ? `${String(controlProps.value ?? "").length}/${controlProps.maxLength}`
      : null;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {multiline ? (
        <textarea
          rows={4}
          {...(controlProps as ComponentProps<"textarea">)}
          {...sharedProps}
          className={`${sharedProps.className} resize-y`}
        />
      ) : (
        <input
          {...(controlProps as ComponentProps<"input">)}
          {...sharedProps}
        />
      )}
      {(error || count) && (
        <div className="flex justify-between gap-3 text-xs">
          <span
            id={errorId}
            role={error ? "alert" : undefined}
            className="text-red-600"
          >
            {error}
          </span>
          {count && <span className="ml-auto text-slate-600">{count}</span>}
        </div>
      )}
    </div>
  );
}

export default TextField;
