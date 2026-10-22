import { useId, useState, type SubmitEvent } from "react";
import Button from "../Button";
import Modal from "../Modal";
import TextField from "../TextField";
import { createGroup, updateGroup, type Group } from "../../services/groups";

interface CreateGroupModalProps {
  group?: Group;
  onClose: () => void;
  onSave: (group: Group) => void;
}

function CreateGroupModal({ group, onClose, onSave }: CreateGroupModalProps) {
  const formId = useId();
  const title = group ? "Edit group" : "Create group";
  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      onSave(
        group
          ? await updateGroup(group.id, name.trim(), description.trim())
          : await createGroup(name.trim(), description.trim()),
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save group");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={title}
      isOpen
      onClose={onClose}
      actions={
        <>
          <Button size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            size="sm"
            disabled={busy || !name.trim()}
            aria-busy={busy}
            aria-label={busy ? "Saving group" : title}
          >
            {busy ? "Saving..." : group ? "Save" : "Create"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={create}
        aria-label={title}
        className="flex flex-col gap-4"
      >
        <TextField
          label="Group name"
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={100}
        />
        <TextField
          label="Description (optional)"
          multiline
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={1000}
        />
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

export default CreateGroupModal;
