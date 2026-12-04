import { useContext } from "react";
import { NotificationsContext } from "../context/NotificationsContext";

export function useUnreadNotifications() {
  const notifications = useContext(NotificationsContext);
  if (!notifications) {
    throw new Error(
      "useUnreadNotifications must be used inside a NotificationsProvider",
    );
  }
  return notifications;
}
