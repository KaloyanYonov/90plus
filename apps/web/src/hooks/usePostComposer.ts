import { useState } from "react";
import { uploadAttachments } from "../services/images";
import { createPost, updatePost, type Post } from "../services/posts";
import type { Team } from "../services/teams";
import { createGroupPost } from "../services/groups";

export function usePostComposer(
  onPublish: (post: Post) => void,
  groupId?: number,
  editing?: Post,
) {
  const [content, setContent] = useState(editing?.content ?? "");
  const [teams, setTeams] = useState<Team[]>(
    () => editing?.teams.map((team) => ({ ...team, leagues: [] })) ?? [],
  );
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [isTaggingTeams, setIsTaggingTeams] = useState(false);

  const isEmpty =
    content.trim().length === 0 &&
    files.length === 0 &&
    (editing?.images.length ?? 0) === 0;

  async function save(post: Post) {
    onPublish(
      await updatePost(post.id, {
        content: content.trim(),
        teamIds: teams.map((team) => team.id),
      }),
    );
  }

  async function create() {
    const input = {
      content: content.trim(),
      teamIds: teams.map((team) => team.id),
      images: await uploadAttachments(files),
    };
    const post = await (groupId === undefined
      ? createPost(input)
      : createGroupPost(groupId, input));
    setContent("");
    setTeams([]);
    setFiles([]);
    setIsTaggingTeams(false);
    onPublish(post);
  }

  async function publish() {
    if (isEmpty || isPublishing) return;

    setError("");
    setIsPublishing(true);
    try {
      await (editing ? save(editing) : create());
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
    files,
    setFiles,
    error,
    isEmpty,
    isPublishing,
    isTaggingTeams,
    setIsTaggingTeams,
    publish,
  };
}
