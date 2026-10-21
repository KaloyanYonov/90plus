import ShieldIcon from "../icons/ShieldIcon";

interface TagTeamsButtonProps {
  isActive: boolean;
  onClick: () => void;
}

function TagTeamsButton({ isActive, onClick }: TagTeamsButtonProps) {
  return (
    <button
      type="button"
      title="Tag teams"
      aria-label="Tag teams"
      aria-pressed={isActive}
      onClick={onClick}
      className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-midnight-soft hover:text-ink aria-pressed:bg-midnight-soft aria-pressed:text-brand-400"
    >
      <ShieldIcon className="size-6" />
    </button>
  );
}

export default TagTeamsButton;
