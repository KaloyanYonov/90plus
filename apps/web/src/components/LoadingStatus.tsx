interface LoadingStatusProps {
  message: string;
  className?: string;
}

function LoadingStatus({ message, className }: LoadingStatusProps) {
  return (
    <p role="status" className={className}>
      {message}
    </p>
  );
}

export default LoadingStatus;
