"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ClientNotification } from "../utils/notifications";

interface NotificationsContextValue {
  notifications: readonly ClientNotification[];
  readIds: ReadonlySet<string>;
  unreadCount: number;
  loading: boolean;
  error: unknown;
  reload: () => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);
const unavailable: NotificationsContextValue = {
  notifications: [],
  readIds: new Set(),
  unreadCount: 0,
  loading: false,
  error: null,
  reload: () => {},
  markRead: () => {},
  markAllRead: () => {},
};

export function useNotifications(): NotificationsContextValue {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error("Use NotificationsProvider antes de consultar notificações.");
  return context;
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  return <NotificationsContext.Provider value={unavailable}>{children}</NotificationsContext.Provider>;
}
