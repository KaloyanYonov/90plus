import { useState } from "react";
import Button from "../Button";
import FollowIcon from "../icons/FollowIcon";
import { setFollowing, type FollowSummary } from "../../services/follows";

interface FollowButtonProps {
  userId: number;
  isFollowing: boolean;
  onChange: (summary: FollowSummary) => void;
}

function FollowButton({ userId, isFollowing, onChange }: FollowButtonProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function toggleFollow() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      onChange(await setFollowing(userId, !isFollowing));
    } catch {
      setError("Could not update your follow. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="shrink-0 self-start sm:self-end">
      <Button
        variant={isFollowing ? "destructive" : "secondary"}
        glove={false}
        className="h-10 w-32 shrink-0"
        aria-label={isFollowing ? "Unfollow" : "Follow"}
        title={isFollowing ? "Unfollow" : "Follow"}
        aria-pressed={isFollowing}
        aria-busy={pending}
        disabled={pending}
        onClick={() => void toggleFollow()}
      >
        <FollowIcon following={isFollowing} className="size-5 shrink-0" />
        <span>{isFollowing ? "Unfollow" : "Follow"}</span>
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export default FollowButton;
