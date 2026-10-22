import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import Button from "../components/Button";
import LoadingStatus from "../components/LoadingStatus";
import CreateGroupModal from "../components/groups/CreateGroupModal";
import LogOutIcon from "../components/icons/LogOutIcon";
import PlusIcon from "../components/icons/PlusIcon";
import {
  fetchGroups,
  joinGroup,
  leaveGroup,
  type Group,
} from "../services/groups";

function GroupListItem({
  group,
  busy,
  onChangeMembership,
}: {
  group: Group;
  busy: boolean;
  onChangeMembership: (group: Group) => void;
}) {
  return (
    <li className="relative isolate flex items-center justify-between gap-4 rounded-2xl border border-line bg-raised p-5 transition hover:border-brand-500/40 hover:bg-raised/80">
      <Link
        to={`/groups/${group.id}`}
        className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
      >
        <span className="sr-only">{group.name}</span>
      </Link>
      <div className="min-w-0">
        <h2 className="break-words font-semibold text-brand-400">
          {group.name}
        </h2>
        <p className="mt-1 break-words text-sm text-ink-soft">
          {group.description}
        </p>
        <p className="mt-2 text-xs text-ink-faint">
          {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
        </p>
      </div>
      <Button
        className="relative z-10 shrink-0"
        disabled={busy || group.isCreator}
        onClick={() => onChangeMembership(group)}
        aria-label={`${group.isMember ? "Leave" : "Join"} ${group.name}`}
        title={
          group.isCreator ? "Creators cannot leave their own group" : undefined
        }
      >
        {group.isMember ? <LogOutIcon /> : <PlusIcon />}
        {group.isMember ? "Leave group" : "Join group"}
      </Button>
    </li>
  );
}

function GroupsPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchGroups()
      .then((loaded) => {
        setGroups(loaded);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not load groups. Please reload to try again.");
        setLoading(false);
      });
  }, []);

  async function changeMembership(group: Group) {
    if (busy || group.isCreator) return;
    setBusy(true);
    setError("");
    try {
      const updated = await (group.isMember
        ? leaveGroup(group.id)
        : joinGroup(group.id));
      setGroups((current) =>
        current.map((item) => (item.id === group.id ? updated : item)),
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not update membership",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Groups</h1>
        <Button variant="primary" onClick={() => setCreating(true)}>
          <PlusIcon />
          Create group
        </Button>
      </header>
      {error && (
        <p role="alert" className="mt-4 text-red-400">
          {error}
        </p>
      )}
      {loading ? (
        <LoadingStatus message="Loading groups..." />
      ) : (
        <ul aria-label="Available groups" className="mt-6 flex flex-col gap-4">
          {groups.map((group) => (
            <GroupListItem
              key={group.id}
              group={group}
              busy={busy}
              onChangeMembership={(target) => void changeMembership(target)}
            />
          ))}
          {groups.length === 0 && !error && (
            <li className="text-ink-soft">
              No groups yet. Create the first one.
            </li>
          )}
        </ul>
      )}
      {creating && (
        <CreateGroupModal
          onClose={() => setCreating(false)}
          onSave={(group) => {
            setCreating(false);
            void navigate(`/groups/${group.id}`);
          }}
        />
      )}
    </div>
  );
}

export default GroupsPage;
