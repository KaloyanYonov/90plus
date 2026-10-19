import { useEffect, useId, useRef, type ReactNode } from "react";

interface ModalProps {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  actions?: ReactNode;
  compact?: boolean;
  children: ReactNode;
}

function Modal({
  title,
  isOpen,
  onClose,
  actions,
  compact,
  children,
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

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
      onCancel={onClose}
      onMouseDown={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className={`m-auto w-full overflow-visible rounded-lg border-0 bg-raised p-0 text-ink shadow-lg backdrop:bg-black/70 ${
        compact
          ? "max-w-[min(32rem,100%-2rem)]"
          : "max-w-[min(40rem,100%-2rem)] min-h-[min(23rem,100%-2rem)]"
      }`}
    >
      <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      </header>
      <div className="px-5 py-4">{children}</div>
    </dialog>
  );
}

export default Modal;
