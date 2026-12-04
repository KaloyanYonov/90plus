import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type Notification,
} from "../services/notifications";
import { useUnreadNotifications } from "./useUnreadNotifications";

interface NotificationsState {
  notifications: Notification[];
  nextCursor: string | null;
  isLoading: boolean;
  error: string;
}

export function useNotifications() {
  const { syncUnreadCount } = useUnreadNotifications();
  const [state, setState] = useState<NotificationsState>({
    notifications: [],
    nextCursor: null,
    isLoading: true,
    error: "",
  });
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [actionError, setActionError] = useState("");
  const latestRequest = useRef(0);

  const loadPage = useCallback((cursor: string | null) => {
    const request = (latestRequest.current += 1);
    return fetchNotifications(cursor)
      .then((page) => {
        if (latestRequest.current !== request) return;
        setState((current) => ({
          notifications: cursor
            ? [...current.notifications, ...page.notifications]
            : page.notifications,
          nextCursor: page.nextCursor,
          isLoading: false,
          error: "",
        }));
      })
      .catch(() => {
        if (latestRequest.current !== request) return;
        setState((current) => ({
          ...current,
          isLoading: false,
          error: "Could not load your notifications. Please try again.",
        }));
      });
  }, []);

  useEffect(() => {
    void loadPage(null);
  }, [loadPage]);

  const { notifications, nextCursor, isLoading, error } = state;

  const startLoading = useCallback(() => {
    setState((current) => ({ ...current, isLoading: true, error: "" }));
  }, []);

  const loadMore = useCallback(() => {
    if (isLoading || nextCursor === null) return;
    startLoading();
    void loadPage(nextCursor);
  }, [isLoading, loadPage, nextCursor, startLoading]);

  const retry = useCallback(() => {
    if (isLoading) return;
    startLoading();
    void loadPage(nextCursor);
  }, [isLoading, loadPage, nextCursor, startLoading]);

  const markRead = useCallback(
    (id: number) => {
      setState((current) => ({
        ...current,
        notifications: current.notifications.map((notification) =>
          notification.id === id
            ? { ...notification, isRead: true }
            : notification,
        ),
      }));
      markNotificationRead(id)
        .then(syncUnreadCount)
        .catch(() => {});
    },
    [syncUnreadCount],
  );

  const markAllRead = useCallback(async () => {
    setIsMarkingAll(true);
    setActionError("");
    try {
      syncUnreadCount(await markAllNotificationsRead());
      setState((current) => ({
        ...current,
        notifications: current.notifications.map((notification) => ({
          ...notification,
          isRead: true,
        })),
      }));
    } catch {
      setActionError(
        "Could not mark your notifications as read. Please try again.",
      );
    } finally {
      setIsMarkingAll(false);
    }
  }, [syncUnreadCount]);

  return {
    notifications,
    isLoading,
    error,
    hasMore: nextCursor !== null,
    loadMore,
    retry,
    markRead,
    markAllRead,
    isMarkingAll,
    actionError,
  };
}
