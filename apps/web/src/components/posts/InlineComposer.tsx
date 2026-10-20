import { useState, type SubmitEvent } from "react";
import Avatar from "../Avatar";
import Button from "../Button";
import ImagesField from "../ImagesField";
import PostTeamsField from "./PostTeamsField";
import { usePostComposer } from "../../hooks/usePostComposer";
import { useViewer } from "../../hooks/useViewer";
import { POST_MAX_LENGTH, type Post } from "../../services/posts";
import { profileDisplayName } from "../../utils/profile";

interface InlineComposerProps {
  onPublish: (post: Post) => void;
}

function InlineComposer({ onPublish }: InlineComposerProps) {
  const { profile } = useViewer();
  const [isExpanded, setIsExpanded] = useState(false);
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
    publish,
  } = usePostComposer((post) => {
    setIsExpanded(false);
    onPublish(post);
  });

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void publish();
  }

  return (
    <section
      aria-label="Create post"
      className="border-b border-line px-1 py-3"
    >
      <form onSubmit={handleSubmit} className="flex gap-3">
        <Avatar
          name={profile ? profileDisplayName(profile) : "You"}
          pictureUrl={profile?.profilePictureUrl ?? null}
          size="sm"
        />

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <textarea
            aria-label="What's on your mind?"
            placeholder="What's on your mind?"
            name="content"
            value={content}
            rows={isExpanded ? 2 : 1}
            maxLength={POST_MAX_LENGTH}
            onFocus={() => setIsExpanded(true)}
            onChange={(event) => setContent(event.target.value)}
            className="w-full resize-none bg-transparent py-1 text-xl text-ink placeholder:text-ink-faint focus:outline-none"
          />

          {isExpanded && (
            <>
              <PostTeamsField selected={teams} onChange={setTeams} />

              {error && (
                <p role="alert" className="text-sm text-red-400">
                  {error}
                </p>
              )}

              <div className="border-t border-line pt-2">
                <ImagesField files={files} onChange={setFiles}>
                  <div className="flex items-center gap-3">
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
              </div>
            </>
          )}
        </div>
      </form>
    </section>
  );
}

export default InlineComposer;
