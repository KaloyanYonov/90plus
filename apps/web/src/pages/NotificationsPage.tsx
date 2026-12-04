import Button from "../components/Button";
import LoadingStatus from "../components/LoadingStatus";
import NotificationItem from "../components/notifications/NotificationItem";
import { useNotifications } from "../hooks/useNotifications";
import { useUnreadNotifications } from "../hooks/useUnreadNotifications";

function NotificationsPage() {
  const { unreadCount } = useUnreadNotifications();
  const {
    notifications,
    isLoading,
    error,
    hasMore,
    loadMore,
    retry,
    markRead,
    markAllRead,
    isMarkingAll,
    actionError,
  } = useNotifications();
  const hasUnread =
    unreadCount > 0 ||
    notifications.some((notification) => !notification.isRead);

  return (
    <div className="mx-auto max-w-3xl">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <Button
          disabled={!hasUnread || isMarkingAll}
          onClick={() => void markAllRead()}
        >
          Mark all as read
        </Button>
      </header>

      {actionError && (
        <p role="alert" className="mt-4 text-sm text-red-400">
          {actionError}
        </p>
      )}

      {notifications.length === 0 && isLoading && (
        <LoadingStatus message="Loading notifications..." className="mt-6" />
      )}

      {notifications.length === 0 && !isLoading && !error && (
        <p className="mt-6 rounded-2xl border border-dashed border-line px-6 py-12 text-center text-ink-soft">
          No notifications yet. Reactions and comments on your posts will show
          up here.
        </p>
      )}

      {notifications.length > 0 && (
        <ul aria-label="Notifications" className="mt-6 flex flex-col gap-3">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onOpen={markRead}
            />
          ))}
        </ul>
      )}

      {notifications.length > 0 && isLoading && (
        <LoadingStatus
          message="Loading more notifications..."
          className="mt-4 text-sm text-ink-soft"
        />
      )}

      {error && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
          <Button size="sm" onClick={retry}>
            Retry
          </Button>
        </div>
      )}

      {hasMore && !error && (
        <Button className="mt-4 w-full" onClick={loadMore} disabled={isLoading}>
          Load more notifications
        </Button>
      )}
    </div>
  );
}

export default NotificationsPage;
