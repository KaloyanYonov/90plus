import { useId, useState, type ReactNode, type SubmitEvent } from "react";
import Button from "./Button";
import ImagesField from "./ImagesField";
import Modal from "./Modal";
import TextField from "./TextField";

interface ComposerModalProps {
  title: string;
  label: string;
  placeholder: string;
  submitLabel: string;
  maxLength: number;
  initialValue?: string;
  rows?: number;
  compact?: boolean;
  children?: ReactNode;
  onClose: () => void;
  onSubmit: (content: string, files: File[]) => Promise<unknown>;
}

function ComposerModal({
  title,
  label,
  placeholder,
  submitLabel,
  maxLength,
  initialValue = "",
  rows = 3,
  compact,
  children,
  onClose,
  onSubmit,
}: ComposerModalProps) {
  const formId = useId();
  const [content, setContent] = useState(initialValue);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  const isEmpty = content.trim().length === 0 && files.length === 0;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isEmpty || isPublishing) return;

    setError("");
    setIsPublishing(true);
    try {
      await onSubmit(content.trim(), files);
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Please try again.",
      );
      setIsPublishing(false);
    }
  }

  return (
    <Modal
      title={title}
      isOpen
      compact={compact}
      onClose={onClose}
      actions={
        <>
          <Button size="lg" onClick={onClose}>
            Discard
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            form={formId}
            disabled={isEmpty || isPublishing}
            aria-busy={isPublishing}
          >
            {isPublishing ? "Posting..." : submitLabel}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        aria-label={title}
        className="flex flex-col gap-4"
      >
        <TextField
          multiline
          autoFocus
          label={label}
          name="content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={maxLength}
          rows={rows}
          placeholder={placeholder}
        />

        <ImagesField files={files} onChange={setFiles}>
          <span className="text-xs text-ink-soft">
            {content.length}/{maxLength}
          </span>
        </ImagesField>

        {children}

        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

export default ComposerModal;
