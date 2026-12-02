import { useId, type SubmitEvent } from "react";
import Button from "../Button";
import ImagesField from "../ImagesField";
import Modal from "../Modal";
import PostTeamsField from "./PostTeamsField";
import TagTeamsButton from "./TagTeamsButton";
import TextField from "../TextField";
import { usePostComposer } from "../../hooks/usePostComposer";
import { POST_MAX_LENGTH, type Post } from "../../services/posts";

interface CreatePostModalProps {
  groupId?: number;
  editing?: Post;
  onClose: () => void;
  onPublish: (post: Post) => void;
}

function CreatePostModal({
  onClose,
  onPublish,
  groupId: newPostGroupId,
  editing,
}: CreatePostModalProps) {
  const formId = useId();
  const groupId = editing ? editing.groupId : newPostGroupId;
  const title = editing ? "Edit post" : "New post";
  const submitLabel = editing ? "Save" : "Post";
  const busyLabel = editing ? "Saving..." : "Posting...";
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
  } = usePostComposer(onPublish, groupId, editing);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void publish();
  }

  const tagTeamsButton = groupId === undefined && (
    <TagTeamsButton
      isActive={isTaggingTeams}
      onClick={() => setIsTaggingTeams(!isTaggingTeams)}
    />
  );
  const counter = (
    <span className="ml-auto text-xs text-ink-soft">
      {content.length}/{POST_MAX_LENGTH}
    </span>
  );

  return (
    <Modal
      title={title}
      isOpen
      onClose={onClose}
      actions={
        <>
          <Button size="lg" onClick={onClose}>
            Discard
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            form={formId}
            disabled={isEmpty || isPublishing}
            aria-busy={isPublishing}
          >
            {isPublishing ? busyLabel : submitLabel}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        aria-label={editing ? "Edit post" : "Create post"}
        className="flex flex-col gap-4"
      >
        <TextField
          multiline
          autoFocus
          label="What's on your mind?"
          name="content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={POST_MAX_LENGTH}
          rows={3}
          placeholder="Share your take on the game"
        />

        <div className="flex flex-col gap-3">
          {editing ? (
            <div className="flex min-h-9 items-center gap-1">
              {tagTeamsButton}
              {counter}
            </div>
          ) : (
            <ImagesField
              files={files}
              onChange={setFiles}
              leading={tagTeamsButton}
            >
              {counter}
            </ImagesField>
          )}
          {groupId === undefined && (
            <PostTeamsField
              selected={teams}
              onChange={setTeams}
              isOpen={isTaggingTeams}
            />
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

export default CreatePostModal;
