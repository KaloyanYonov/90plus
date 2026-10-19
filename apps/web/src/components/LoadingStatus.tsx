import GloveIcon from "./icons/GloveIcon";

interface LoadingStatusProps {
  message: string;
  className?: string;
}

function LoadingStatus({ message, className = "" }: LoadingStatusProps) {
  return (
    <p role="status" className={`flex items-center gap-2 ${className}`}>
      <GloveIcon className="gk-glove-parry h-4 w-4 shrink-0 text-pitch-400" />
      {message}
    </p>
  );
}

export default LoadingStatus;
