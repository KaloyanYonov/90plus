import { useState, type SubmitEvent } from "react";
import PostTeamsField from "./PostTeamsField";
import TextField from "../TextField";
import { createPost, POST_MAX_LENGTH, type Post } from "../../services/posts";
import type { Team } from "../../services/teams";

function CreatePostForm({ onPublish }: { onPublish: (post: Post) => void }) {
  const [content, setContent] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [error, setError] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  const isEmpty = content.trim().length === 0;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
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

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Create post"
      className="flex flex-col gap-4"
    >
      <TextField
        multiline
        showCount
        label="What's happening?"
        name="content"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={POST_MAX_LENGTH}
        rows={3}
        placeholder="Share your take on the game"
      />

      <PostTeamsField selected={teams} onChange={setTeams} />

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isEmpty || isPublishing}
          aria-busy={isPublishing}
          className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {isPublishing ? "Posting..." : "Post"}
        </button>
      </div>
    </form>
  );
}

export default CreatePostForm;
