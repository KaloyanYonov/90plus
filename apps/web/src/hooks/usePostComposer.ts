import { useState } from "react";
import { createPost, type Post } from "../services/posts";
import type { Team } from "../services/teams";

export function usePostComposer(onPublish: (post: Post) => void) {
  const [content, setContent] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [error, setError] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  const isEmpty = content.trim().length === 0;

  async function publish() {
    if (isEmpty || isPublishing) return;

    setError("");
    setIsPublishing(true);
    try {
      const post = await createPost({
        content: content.trim(),
        teamIds: teams.map((team) => team.id),
      });
      setContent("");
      setTeams([]);
      onPublish(post);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not publish your post. Please try again.",
      );
    } finally {
      setIsPublishing(false);
    }
  }

  return {
    content,
    setContent,
    teams,
    setTeams,
    error,
    isEmpty,
    isPublishing,
    publish,
  };
}
