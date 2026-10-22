import { useEffect, useState } from "react";
import Button from "../Button";
import TextField from "../TextField";
import Modal from "../Modal";
import PlusIcon from "../icons/PlusIcon";
import UserResultCard from "../search/UserResultCard";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useUserSearch } from "../../hooks/useUserSearch";
import {
  addGroupMember,
  fetchMembers,
  removeGroupMember,
  type Group,
  type GroupMember,
} from "../../services/groups";

function GroupMembersModal({
  group,
  onCountChange,
  onClose,
}: {
  group: Group;
  onCountChange: (count: number) => void;
  onClose: () => void;
}) {
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [query, setQuery] = useState("");
  const search = useUserSearch(useDebouncedValue(query, 300));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchMembers(group.id)
      .then((loaded) => {
        setMembers(loaded);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not load members. Please reload to try again.");
        setLoading(false);
      });
  }, [group.id]);

  async function change(userId: number, add: boolean) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const updated = await (add
        ? addGroupMember(group.id, userId)
        : removeGroupMember(group.id, userId));
      setMembers(updated);
      onCountChange(updated.length);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not update members",
      );
    } finally {
      setBusy(false);
    }
  }

  const candidates = search.users.filter(
    (user) => !members.some((member) => member.id === user.id),
  );

  return (
    <Modal
      title="Members"
      isOpen
      compact
      onClose={onClose}
      actions={<Button onClick={onClose}>Close</Button>}
    >
      <section
        aria-label="Group members"
        className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto"
      >
        {loading && <p role="status">Loading members...</p>}
        {error && (
          <p role="alert" className="text-red-400">
            {error}
          </p>
        )}

        {members.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold tracking-wide text-ink-faint uppercase">
              {members.length} {members.length === 1 ? "member" : "members"}
            </p>
            <ul className="flex flex-col gap-2">
              {members.map((member) => (
                <li key={member.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <UserResultCard
                      user={member}
                      note={
                        !group.isCreator && member.id === group.creatorId
                          ? "Creator"
                          : undefined
                      }
                    />
                  </div>
                  {group.isCreator && (
                    <div className="flex w-11 shrink-0 items-center justify-center">
                      {member.id === group.creatorId ? (
                        <span
                          title="Creator"
                          className="text-sm font-bold text-ink-faint"
                        >
                          C<span className="sr-only">reator</span>
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busy}
                          onClick={() => void change(member.id, false)}
                          aria-label={`Remove ${member.username}`}
                          title={`Remove ${member.username}`}
                        >
                          <PlusIcon className="size-5 rotate-45" />
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {group.isCreator && (
          <div className="flex flex-col gap-3 border-t border-line pt-4">
            <TextField
              label="Find people to add"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={50}
              placeholder="Search by name or username"
            />
            {search.isLoading && <p role="status">Searching...</p>}
            {search.error && (
              <div className="flex flex-wrap items-center gap-3">
                <p role="alert" className="text-sm text-red-400">
                  {search.error}
                </p>
                <Button size="sm" onClick={search.retry}>
                  Retry search
                </Button>
              </div>
            )}
            {search.isSearching &&
              !search.isLoading &&
              !search.error &&
              candidates.length === 0 && (
                <p className="text-sm text-ink-soft">
                  {search.users.length === 0
                    ? "No people match that search."
                    : "Everyone matching that search is already a member."}
                </p>
              )}
            <ul className="flex flex-col gap-2">
              {candidates.map((user) => (
                <li key={user.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <UserResultCard user={user} />
                  </div>
                  <div className="flex w-11 shrink-0 items-center justify-center">
                    <Button
                      size="sm"
                      disabled={busy || loading}
                      onClick={() => void change(user.id, true)}
                      aria-label={`Add ${user.username}`}
                      title={`Add ${user.username}`}
                    >
                      <PlusIcon className="size-5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            {search.hasMore && (
              <Button disabled={search.isLoading} onClick={search.loadMore}>
                More people
              </Button>
            )}
          </div>
        )}
      </section>
    </Modal>
  );
}

export default GroupMembersModal;
