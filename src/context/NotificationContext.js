// ─── NOTIFICATION CONTEXT ─────────────────────────────────────────────────────
// Centralized notification state. Every module calls createNotification() here.
// UI reads from context — never depends on FCM to function.

import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import {
  safeType,
  safePriority,
  safeScope,
  safeEntityType,
  PRIORITY_ORDER,
} from "../constants/notificationConstants";
import {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  registerPushToken,
} from "../services/notificationService";
import { useUser } from "./UserContext";

const NotificationContext = createContext();

// ── ID Generator ─────────────────────────────────────────────────────────────
const generateId = () =>
  `notif-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

// ── Build Notification Object ────────────────────────────────────────────────
// Validates and normalises all fields. Unknown values get safe fallbacks.
const buildNotification = (payload) => ({
  id: generateId(),
  title: payload.title || "Notification",
  body: payload.body || "",
  type: safeType(payload.type),
  scope: safeScope(payload.scope),
  priority: safePriority(payload.priority),
  entityType: safeEntityType(payload.entityType),
  entityId: payload.entityId || "",
  isRead: false,
  isNew: true,
  createdAt: new Date().toISOString(),
});

// ── Provider ─────────────────────────────────────────────────────────────────
export function NotificationProvider({ children }) {
  const { user } = useUser();
  const userId = user?.id;
  const [notifState, setNotifState] = useState({ ownerId: null, items: [] });

  const syncNotifications = useCallback(
    (data, owner = userId) => {
      const mapped = (data || []).map((n) => ({
        id: String(n.id),
        title: n.title,
        body: n.content || n.message || "",
        type: n.type || "info",
        priority: n.priority ? n.priority.toUpperCase() : "MEDIUM",
        entityType: n.entity_type || "system",
        entityId: String(n.entity_id || ""),
        isRead: Boolean(n.is_read),
        isNew: !Boolean(n.is_read),
        createdAt: n.created_at || new Date().toISOString(),
      }));
      setNotifState({ ownerId: owner || null, items: mapped });
    },
    [userId]
  );

  const fetchNotifications = useCallback(async () => {
    if (!userId) {
      setNotifState({ ownerId: null, items: [] });
      return [];
    }
    try {
      const res = await getMyNotifications();
      syncNotifications(res, userId);
      return res;
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
      return [];
    }
  }, [userId, syncNotifications]);

  React.useEffect(() => {
    if (!userId) {
      return;
    }

    let isCancelled = false;

    getMyNotifications()
      .then((res) => {
        if (!isCancelled) {
          syncNotifications(res, userId);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          console.error("Failed to fetch notifications:", err);
        }
      });

    registerPushToken();

    return () => {
      isCancelled = true;
    };
  }, [userId, syncNotifications]);

  const activeNotifications = useMemo(
    () => (userId && notifState.ownerId === userId ? notifState.items : []),
    [userId, notifState]
  );

  // ── Computed values ────────────────────────────────────────────────────────
  const unreadCount = useMemo(
    () => activeNotifications.filter((n) => !n.isRead).length,
    [activeNotifications]
  );

  const hasNew = useMemo(
    () => activeNotifications.some((n) => n.isNew),
    [activeNotifications]
  );

  // ── Create Notification ────────────────────────────────────────────────────
  // This is the SINGLE entry point. All modules call this.
  const createNotification = useCallback(
    (payload) => {
      const notification = buildNotification(payload);

      setNotifState((prev) => ({
        ownerId: userId || prev.ownerId,
        items: [notification, ...(prev.ownerId === userId ? prev.items : [])],
      }));

      // FCM HOOK — uncomment when backend is ready
      // sendPushNotification({
      //   token: userFCMToken,
      //   title: notification.title,
      //   body: notification.body,
      //   data: {
      //     entityType: notification.entityType,
      //     entityId: notification.entityId,
      //     priority: notification.priority,
      //   },
      // });

      return notification;
    },
    [userId]
  );

  // ── Mark single notification as read ───────────────────────────────────────
  const markAsRead = useCallback(
    async (id) => {
      if (!userId) return;
      setNotifState((prev) => ({
        ...prev,
        items: prev.items.map((n) =>
          n.id === id ? { ...n, isRead: true, isNew: false } : n
        ),
      }));
      try {
        await markNotificationRead(id);
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
        await fetchNotifications();
      }
    },
    [userId, fetchNotifications]
  );

  // ── Mark all as read ───────────────────────────────────────────────────────
  const markAllRead = useCallback(async () => {
    if (!userId) return;
    setNotifState((prev) => ({
      ...prev,
      items: prev.items.map((n) => ({ ...n, isRead: true, isNew: false })),
    }));
    try {
      await markAllNotificationsRead();
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
      await fetchNotifications();
    }
  }, [userId, fetchNotifications]);

  // ── Mark all as seen (clear isNew — called when Notifications screen opens)
  const markAllSeen = useCallback(() => {
    setNotifState((prev) => ({
      ...prev,
      items: prev.items.map((n) => ({ ...n, isNew: false })),
    }));
  }, []);

  // ── Query: notifications for a specific entity ────────────────────────────
  const getByEntity = useCallback(
    (entityType, entityId) =>
      activeNotifications.filter(
        (n) => n.entityType === entityType && n.entityId === entityId
      ),
    [activeNotifications]
  );

  // ── Query: has unread notifications for entity (for dot indicators) ────────
  const hasUnreadForEntity = useCallback(
    (entityType, entityId) =>
      activeNotifications.some(
        (n) => n.entityType === entityType && n.entityId === entityId && !n.isRead
      ),
    [activeNotifications]
  );

  // ── Sorted notifications (by priority order, then by date desc) ────────────
  const sortedNotifications = useMemo(() => {
    return [...activeNotifications].sort((a, b) => {
      const priorityDiff =
        (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99);
      if (priorityDiff !== 0) return priorityDiff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [activeNotifications]);

  // ── Context value ──────────────────────────────────────────────────────────
  const value = useMemo(
    () => ({
      notifications: sortedNotifications,
      unreadCount,
      hasNew,
      createNotification,
      markAsRead,
      markAllRead,
      markAllSeen,
      getByEntity,
      hasUnreadForEntity,
      fetchNotifications,
      refetchNotifications: fetchNotifications,
    }),
    [
      sortedNotifications,
      unreadCount,
      hasNew,
      createNotification,
      markAsRead,
      markAllRead,
      markAllSeen,
      getByEntity,
      hasUnreadForEntity,
      fetchNotifications,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}

// ── Hook ─────────────────────────────────────────────────────────────────────
export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return ctx;
}
