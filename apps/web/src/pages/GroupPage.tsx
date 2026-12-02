import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Button from "../components/Button";
import LoadingStatus from "../components/LoadingStatus";
import Modal from "../components/Modal";
import CreateGroupModal from "../components/groups/CreateGroupModal";
import GroupMembersModal from "../components/groups/GroupMembersModal";
import EditIcon from "../components/icons/EditIcon";
import GroupsIcon from "../components/icons/GroupsIcon";
import LogOutIcon from "../components/icons/LogOutIcon";
import MoreIcon from "../components/icons/MoreIcon";
import PlusIcon from "../components/icons/PlusIcon";
import TrashIcon from "../components/icons/TrashIcon";
import CreatePostModal from "../components/posts/CreatePostModal";
import Feed from "../components/posts/Feed";
import { useFeed } from "../hooks/useFeed";
import {
  deleteGroup,
  fetchGroup,
  joinGroup,
  leaveGroup,
  type Group,
} from "../services/groups";

const ACTIONS_ID = "group-actions-menu";

function GroupContent({ id }: { id: number }) {
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [composing, setComposing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [viewingMembers, setViewingMembers] = useState(false);
  const [areActionsOpen, setAreActionsOpen] = useState(false);
  const feed = useFeed(id);

  function closeActions() {
    setAreActionsOpen(false);
  }

  useEffect(() => {
    fetchGroup(id)
      .then((loaded) => setGroup(loaded))
      .catch((cause: Error) => setError(cause.message));
  }, [id]);

  async function changeMembership() {
    if (!group || busy) return;
    setBusy(true);
    setError("");
    try {
      setGroup(await (group.isMember ? leaveGroup(id) : joinGroup(id)));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not update membership",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await deleteGroup(id);
      void navigate("/groups");
    } catch (cause) {
      setConfirmingDelete(false);
      setError(
        cause instanceof Error ? cause.message : "Could not delete group",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!group)
    return error ? (
      <p role="alert">{error}</p>
    ) : (
      <LoadingStatus message="Loading group..." />
    );

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/groups" className="text-sm text-brand-400 hover:underline">
        All groups
      </Link>
      <header className="my-4 rounded-2xl border border-line bg-raised p-5">
        <h1 className="text-2xl font-bold">{group.name}</h1>
        <p className="mt-2 break-words whitespace-pre-line text-ink-soft">
          {group.description}
        </p>
        <p className="mt-2 text-sm text-ink-faint">
          Public group · {group.memberCount}{" "}
          {group.memberCount === 1 ? "member" : "members"}
        </p>
        <div
          className="relative mt-4 flex flex-wrap items-center gap-3"
          onKeyDown={(event) => event.key === "Escape" && closeActions()}
        >
          {group.isMember ? (
            <Button variant="primary" onClick={() => setComposing(true)}>
              New group post
            </Button>
          ) : (
            <Button disabled={busy} onClick={() => void changeMembership()}>
              <PlusIcon />
              Join group
            </Button>
          )}

          <Button
            aria-label={
              areActionsOpen ? "Close group actions" : "More group actions"
            }
            aria-expanded={areActionsOpen}
            aria-controls={ACTIONS_ID}
            onClick={() => setAreActionsOpen(!areActionsOpen)}
            className="ml-auto sm:hidden"
          >
            <MoreIcon />
          </Button>

          {areActionsOpen && (
            <div
              aria-hidden="true"
              onClick={closeActions}
              className="fixed inset-0 z-10 sm:hidden"
            />
          )}

          <div
            id={ACTIONS_ID}
            className={`${
              areActionsOpen ? "flex" : "hidden"
            } absolute top-full right-0 z-20 mt-2 w-56 flex-col gap-1 rounded-xl border border-line bg-raised p-2 shadow-2xl shadow-black/50 sm:contents`}
          >
            <Button
              onClick={() => {
                closeActions();
                setViewingMembers(true);
              }}
              className="justify-start sm:justify-center"
            >
              <GroupsIcon />
              Members
            </Button>
            {group.isMember && !group.isCreator && (
              <Button
                disabled={busy}
                onClick={() => {
                  closeActions();
                  void changeMembership();
                }}
                className="justify-start sm:justify-center"
              >
                <LogOutIcon />
                Leave group
              </Button>
            )}
            {group.isCreator && (
              <>
                <Button
                  onClick={() => {
                    closeActions();
                    setEditing(true);
                  }}
                  className="justify-start sm:justify-center"
                >
                  <EditIcon />
                  Edit group
                </Button>
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={() => {
                    closeActions();
                    setConfirmingDelete(true);
                  }}
                  className="justify-start sm:justify-center"
                >
                  <TrashIcon />
                  Delete group
                </Button>
              </>
            )}
          </div>
        </div>
        {!group.isMember && (
          <p className="mt-3 text-sm text-ink-soft">
            Join to post, comment, and react.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-red-400">
            {error}
          </p>
        )}
      </header>
      <Feed
        posts={feed.posts}
        isLoading={feed.isLoading}
        error={feed.error}
        hasMore={feed.hasMore}
        emptyMessage="No posts in this group yet."
        loadMore={feed.loadMore}
        retry={feed.retry}
        canParticipate={group.isMember}
        onReactionsChange={(postId, reactions) =>
          feed.updatePost(postId, (post) => ({ ...post, reactions }))
        }
        onPostUpdated={(saved) => feed.updatePost(saved.id, () => saved)}
        onPostDeleted={feed.removePost}
      />
      {viewingMembers && (
        <GroupMembersModal
          key={`${id}:${group.isMember}`}
          group={group}
          onClose={() => setViewingMembers(false)}
          onCountChange={(memberCount) =>
            setGroup((current) => current && { ...current, memberCount })
          }
        />
      )}
      {editing && group.isCreator && (
        <CreateGroupModal
          group={group}
          onClose={() => setEditing(false)}
          onSave={(saved) => {
            setGroup(saved);
            setEditing(false);
          }}
        />
      )}
      {confirmingDelete && group.isCreator && (
        <Modal
          title="Delete group"
          isOpen
          compact
          onClose={() => setConfirmingDelete(false)}
          actions={
            <>
              <Button size="sm" onClick={() => setConfirmingDelete(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={busy}
                onClick={() => void remove()}
              >
                <TrashIcon />
                Delete group
              </Button>
            </>
          }
        >
          <p>
            Deleting {group.name} removes its posts, comments, and images for
            everyone. This cannot be undone.
          </p>
        </Modal>
      )}
      {composing && group.isMember && (
        <CreatePostModal
          groupId={id}
          onClose={() => setComposing(false)}
          onPublish={(post) => {
            feed.addPost(post);
            setComposing(false);
          }}
        />
      )}
    </div>
  );
}

function GroupPage() {
  const { groupId } = useParams();
  const id = Number(groupId);
  if (!/^[1-9]\d*$/.test(groupId ?? "") || !Number.isSafeInteger(id))
    return <p>Group not found.</p>;
  return <GroupContent key={id} id={id} />;
}

export default GroupPage;
