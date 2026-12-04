import { createContext } from "react";

export interface NotificationsContextValue {
  unreadCount: number;
  syncUnreadCount: (count: number) => void;
}

export const NotificationsContext =
  createContext<NotificationsContextValue | null>(null);
