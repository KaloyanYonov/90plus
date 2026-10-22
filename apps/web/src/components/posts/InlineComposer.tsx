import type { SubmitEvent } from "react";
import Avatar from "../Avatar";
import Button from "../Button";
import ImagesField from "../ImagesField";
import PostTeamsField from "./PostTeamsField";
import TagTeamsButton from "./TagTeamsButton";
import TextField from "../TextField";
import { usePostComposer } from "../../hooks/usePostComposer";
import { useViewer } from "../../hooks/useViewer";
import { POST_MAX_LENGTH, type Post } from "../../services/posts";
import { profileDisplayName } from "../../utils/profile";

interface InlineComposerProps {
  onPublish: (post: Post) => void;
}

function InlineComposer({ onPublish }: InlineComposerProps) {
  const { profile } = useViewer();
  const {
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
  } = usePostComposer(onPublish);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void publish();
  }

  return (
    <section
      aria-label="Create post"
      className="rounded-2xl border border-line bg-raised p-4 sm:p-5"
    >
      <form onSubmit={handleSubmit} className="flex gap-3">
        <Avatar
          name={profile ? profileDisplayName(profile) : "You"}
          pictureUrl={profile?.profilePictureUrl ?? null}
          size="sm"
        />

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <TextField
            multiline
            bare
            hideLabel
            label="What's on your mind?"
            placeholder="What's on your mind?"
            name="content"
            value={content}
            rows={2}
            maxLength={POST_MAX_LENGTH}
            onChange={(event) => setContent(event.target.value)}
          />

          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3 border-t border-line pt-3">
            <ImagesField
              files={files}
              onChange={setFiles}
              leading={
                <TagTeamsButton
                  isActive={isTaggingTeams}
                  onClick={() => setIsTaggingTeams(!isTaggingTeams)}
                />
              }
            >
              <div className="ml-auto flex items-center gap-3">
                <span className="text-xs text-ink-soft">
                  {content.length}/{POST_MAX_LENGTH}
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isEmpty || isPublishing}
                  aria-busy={isPublishing}
                >
                  {isPublishing ? "Posting..." : "Post"}
                </Button>
              </div>
            </ImagesField>
            <PostTeamsField
              selected={teams}
              onChange={setTeams}
              isOpen={isTaggingTeams}
            />
          </div>
        </div>
      </form>
    </section>
  );
}

export default InlineComposer;
