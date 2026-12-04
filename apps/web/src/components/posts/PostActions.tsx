import { useId, useState } from "react";
import Button from "../Button";
import Modal from "../Modal";
import CreatePostModal from "./CreatePostModal";
import EditIcon from "../icons/EditIcon";
import MoreIcon from "../icons/MoreIcon";
import TrashIcon from "../icons/TrashIcon";
import { deletePost, type Post } from "../../services/posts";

interface PostActionsProps {
  post: Post;
  onUpdated: (post: Post) => void;
  onDeleted: (postId: number) => void;
}

function PostActions({ post, onUpdated, onDeleted }: PostActionsProps) {
  const menuId = useId();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  function closeMenu() {
    setIsMenuOpen(false);
  }

  function closeConfirm() {
    setIsConfirmingDelete(false);
    setDeleteError("");
  }

  function remove() {
    setIsDeleting(true);
    setDeleteError("");
    deletePost(post.id)
      .then(() => onDeleted(post.id))
      .catch((cause: Error) => {
        setDeleteError(cause.message);
        setIsDeleting(false);
      });
  }

  return (
    <div
      className="relative z-20 -my-2 -mr-2 shrink-0"
      onKeyDown={(event) => event.key === "Escape" && closeMenu()}
    >
      <Button
        variant="ghost"
        aria-label="Post options"
        aria-expanded={isMenuOpen}
        aria-controls={menuId}
        onClick={() => setIsMenuOpen(!isMenuOpen)}
      >
        <MoreIcon />
      </Button>

      {isMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className="fixed inset-0 z-10"
          />
          <div
            id={menuId}
            className="absolute top-full right-0 z-20 mt-1 flex w-40 flex-col gap-1 rounded-xl border border-line bg-raised p-2 shadow-2xl shadow-black/50"
          >
            <Button
              variant="ghost"
              onClick={() => {
                closeMenu();
                setIsEditing(true);
              }}
              className="justify-start"
            >
              <EditIcon />
              Edit
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                closeMenu();
                setIsConfirmingDelete(true);
              }}
              className="justify-start"
            >
              <TrashIcon />
              Delete
            </Button>
          </div>
        </>
      )}

      {isEditing && (
        <CreatePostModal
          editing={post}
          onClose={() => setIsEditing(false)}
          onPublish={(saved) => {
            setIsEditing(false);
            onUpdated(saved);
          }}
        />
      )}

      {isConfirmingDelete && (
        <Modal
          title="Delete post"
          isOpen
          compact
          onClose={closeConfirm}
          actions={
            <>
              <Button size="sm" onClick={closeConfirm}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={isDeleting}
                aria-busy={isDeleting}
                onClick={remove}
              >
                <TrashIcon />
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
            </>
          }
        >
          <p>
            This removes the post with its comments and reactions. This cannot
            be undone.
          </p>
          {deleteError && (
            <p role="alert" className="mt-3 text-sm text-red-400">
              {deleteError}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}

export default PostActions;
