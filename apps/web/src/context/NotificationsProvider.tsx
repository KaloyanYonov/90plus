import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router";
import { NotificationsContext } from "./NotificationsContext";
import { fetchUnreadCount } from "../services/notifications";

const POLL_INTERVAL_MS = 30_000;

function NotificationsProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const latestRequest = useRef(0);

  const refresh = useCallback(() => {
    const request = (latestRequest.current += 1);
    return fetchUnreadCount()
      .then((count) => {
        if (latestRequest.current === request) setUnreadCount(count);
      })
      .catch(() => {});
  }, []);

  const syncUnreadCount = useCallback((count: number) => {
    latestRequest.current += 1;
    setUnreadCount(count);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    const timer = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const value = useMemo(
    () => ({ unreadCount, syncUnreadCount }),
    [unreadCount, syncUnreadCount],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export default NotificationsProvider;
