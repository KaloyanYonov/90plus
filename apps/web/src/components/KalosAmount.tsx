import CoinsIcon from "./icons/CoinsIcon";

interface KalosAmountProps {
  amount: number;
  signed?: boolean;
  className?: string;
  iconClassName?: string;
}

function KalosAmount({
  amount,
  signed = false,
  className = "",
  iconClassName = "h-4 w-4",
}: KalosAmountProps) {
  const formatted = amount.toLocaleString("en-US");
  const value = signed && amount > 0 ? `+${formatted}` : formatted;
  return (
    <span
      title="Kalos"
      className={`inline-flex items-center gap-1 tabular-nums ${className}`}
    >
      <CoinsIcon className={`shrink-0 text-amber-300 ${iconClassName}`} />
      <span aria-hidden="true">{value}</span>
      <span className="sr-only">{value} Kalos</span>
    </span>
  );
}

export default KalosAmount;
