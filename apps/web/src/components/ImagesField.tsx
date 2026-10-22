import {
  useEffect,
  useId,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import Button from "./Button";
import ImageIcon from "./icons/ImageIcon";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_ATTACHMENTS,
  imageError,
} from "../services/images";

interface ImagesFieldProps {
  files: File[];
  onChange: (files: File[]) => void;
  leading?: ReactNode;
  children?: ReactNode;
}

function ImagesField({ files, onChange, leading, children }: ImagesFieldProps) {
  const inputId = useId();
  const [error, setError] = useState("");
  const previews = useMemo(
    () => files.map((file) => URL.createObjectURL(file)),
    [files],
  );

  useEffect(() => {
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview));
  }, [previews]);

  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const picked = [...(event.target.files ?? [])];
    event.target.value = "";
    if (picked.length === 0) return;

    const invalid = picked.map((file) => imageError("attachment", file));
    const firstError = invalid.find(Boolean);
    if (firstError) {
      setError(firstError);
      return;
    }
    if (files.length + picked.length > MAX_ATTACHMENTS) {
      setError(`You can add at most ${MAX_ATTACHMENTS} images.`);
      return;
    }

    setError("");
    onChange([...files, ...picked]);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        <label
          htmlFor={inputId}
          title="Add images"
          className={`inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-midnight-soft hover:text-ink ${
            files.length >= MAX_ATTACHMENTS
              ? "pointer-events-none opacity-50"
              : ""
          }`}
        >
          <ImageIcon className="size-6" />
        </label>
        {leading}
        {children}
      </div>

      <input
        id={inputId}
        type="file"
        multiple
        aria-label="Images"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={handleSelect}
        className="sr-only"
      />

      {previews.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {previews.map((preview, index) => (
            <li key={preview} className="relative">
              <img
                src={preview}
                alt={files[index]?.name ?? "Selected image"}
                className="size-20 rounded-lg border border-line object-cover"
              />
              <Button
                variant="danger"
                size="xs"
                aria-label={`Remove ${files[index]?.name ?? "image"}`}
                onClick={() => onChange(files.filter((_, at) => at !== index))}
                className="absolute top-1 right-1 bg-midnight/80"
              >
                X
              </Button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export default ImagesField;
