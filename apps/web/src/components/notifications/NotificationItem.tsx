import { Link } from "react-router";
import Avatar from "../Avatar";
import CommentIcon from "../icons/CommentIcon";
import ThumbIcon from "../icons/ThumbIcon";
import type { Notification } from "../../services/notifications";
import { profileDisplayName } from "../../utils/profile";
import {
  notificationAction,
  notificationKind,
  notificationPath,
  type NotificationKind,
} from "../../utils/notifications";

const KIND_STYLES: Record<NotificationKind, string> = {
  like: "bg-brand-500",
  dislike: "bg-red-500",
  comment: "bg-flare-500",
};

interface NotificationItemProps {
  notification: Notification;
  onOpen: (id: number) => void;
}

function NotificationItem({ notification, onOpen }: NotificationItemProps) {
  const { actor, isRead, preview, createdAt } = notification;
  const name = profileDisplayName(actor);
  const action = notificationAction(notification);
  const kind = notificationKind(notification);

  return (
    <li
      className={`relative isolate flex items-start gap-3 rounded-2xl border p-4 transition hover:border-brand-500/40 ${
        isRead ? "border-line bg-raised" : "border-brand-500/40 bg-brand-500/10"
      }`}
    >
      <Link
        to={notificationPath(notification)}
        onClick={() => {
          if (!isRead) onOpen(notification.id);
        }}
        className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
      >
        <span className="sr-only">
          {name} {action}
          {isRead ? "" : " (unread)"}
        </span>
      </Link>
      <div className="relative shrink-0">
        <Avatar size="sm" name={name} pictureUrl={actor.profilePictureUrl} />
        <span
          aria-hidden="true"
          className={`absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full text-ink ring-2 ring-raised ${KIND_STYLES[kind]}`}
        >
          {kind === "comment" ? (
            <CommentIcon className="h-3 w-3" />
          ) : (
            <ThumbIcon
              filled
              className={`h-3 w-3 ${kind === "dislike" ? "rotate-180" : ""}`}
            />
          )}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm text-ink">
          <span className="font-semibold">{name}</span> {action}
        </p>
        {preview && (
          <p className="mt-1 truncate text-sm text-ink-soft">{preview}</p>
        )}
        <p className="mt-1 text-xs text-ink-faint">
          <time dateTime={createdAt}>
            {new Date(createdAt).toLocaleString()}
          </time>
        </p>
      </div>
      {!isRead && (
        <span
          aria-hidden="true"
          className="mt-1.5 size-2.5 shrink-0 rounded-full bg-flare-500"
        />
      )}
    </li>
  );
}

export default NotificationItem;
