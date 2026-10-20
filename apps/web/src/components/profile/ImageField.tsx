import { useEffect, useId, useMemo, useState, type ChangeEvent } from "react";
import Avatar from "../Avatar";
import Button from "../Button";
import PlusIcon from "../icons/PlusIcon";
import type { ProfileImage } from "../../services/users";
import { ACCEPTED_IMAGE_TYPES, imageError } from "../../services/images";

export interface ImageSelection {
  url: string | null;
  file: File | null;
}

interface ImageFieldProps {
  label: string;
  image: ProfileImage;
  name: string;
  value: ImageSelection;
  onChange: (value: ImageSelection) => void;
}

function ImageField({ label, image, name, value, onChange }: ImageFieldProps) {
  const inputId = useId();
  const [error, setError] = useState("");
  const preview = useMemo(
    () => (value.file ? URL.createObjectURL(value.file) : null),
    [value.file],
  );
  const shown = preview ?? value.url;
  const corner = image === "avatar" ? "-top-1 -right-1" : "top-2 right-2";

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const invalid = imageError(image, file);
    if (invalid) {
      setError(invalid);
      return;
    }

    setError("");
    onChange({ url: value.url, file });
  }

  function handleRemove() {
    setError("");
    onChange({ url: null, file: null });
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>

      <div className={image === "avatar" ? "relative w-fit" : "relative"}>
        {image === "avatar" ? (
          <Avatar name={name} pictureUrl={shown} />
        ) : shown ? (
          <img
            src={shown}
            alt={`${name} cover picture`}
            className="h-32 w-full rounded-lg border border-line object-cover"
          />
        ) : (
          <div className="grid h-32 w-full place-items-center rounded-lg border border-dashed border-line bg-midnight-soft text-sm text-ink-soft">
            No cover image set
          </div>
        )}

        {shown ? (
          <Button
            variant="danger"
            size="xs"
            aria-label={`Remove ${label.toLowerCase()}`}
            onClick={handleRemove}
            className={`absolute bg-midnight/80 ${corner}`}
          >
            X
          </Button>
        ) : (
          <label
            htmlFor={inputId}
            title={`Add ${label.toLowerCase()}`}
            className={`absolute inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-line bg-midnight/80 text-ink-soft hover:text-ink ${corner}`}
          >
            <PlusIcon className="size-4" />
          </label>
        )}
      </div>

      <input
        id={inputId}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={handleSelect}
        className="sr-only"
      />

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export default ImageField;
