import { useEffect, useId, useRef, type ReactNode } from "react";

interface ModalProps {
  title: string;
  variant?: "default" | "image";
  isOpen: boolean;
  onClose: () => void;
  actions?: ReactNode;
  compact?: boolean;
  scrollable?: boolean;
  children: ReactNode;
}

function Modal({
  title,
  variant = "default",
  isOpen,
  onClose,
  actions,
  compact,
  scrollable = false,
  children,
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isImage = variant === "image";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    dialog.showModal();

    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className={`m-auto border-0 p-0 text-ink backdrop:bg-black/75 backdrop:backdrop-blur-sm ${
        scrollable
          ? "max-h-[calc(100dvh-2rem)] overflow-y-auto"
          : "overflow-visible"
      } ${
        isImage
          ? "max-h-none w-fit max-w-[calc(100%-2rem)] bg-transparent"
          : `w-full rounded-2xl bg-raised shadow-2xl shadow-black/50 ring-1 ring-line ${
              compact
                ? "max-w-[min(32rem,100%-2rem)]"
                : "max-w-[min(40rem,100%-2rem)] min-h-[min(23rem,100%-2rem)]"
            }`
      }`}
    >
      <header
        className={
          isImage
            ? "absolute top-2 right-2 z-10"
            : "flex items-center justify-between gap-4 border-b border-line px-6 py-4"
        }
      >
        <h2 id={titleId} className={isImage ? "sr-only" : "text-lg font-bold"}>
          {title}
        </h2>
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      </header>
      <div className={isImage ? undefined : "px-6 py-5"}>{children}</div>
    </dialog>
  );
}

export default Modal;
