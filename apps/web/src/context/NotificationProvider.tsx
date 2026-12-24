import { useCallback, useEffect, useState, type ReactNode } from 'react';

import { useAuth } from '../hooks/useAuth';

import {
  deleteNotification,
  getNotifications,
  getUnreadCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService';

import type { Notification } from '../services/notificationService';

import { createNotificationSocket } from '../services/socket';

import { NotificationContext } from './NotificationContext';

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const { accessToken, user } = useAuth();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const refreshNotifications = useCallback(async () => {
    if (!accessToken || !user) return;

    try {
      const [listResponse, count] = await Promise.all([getNotifications(1, 20), getUnreadCount()]);

      setNotifications(listResponse.notifications);
      setTotal(listResponse.total);
      setUnreadCount(count);
      setPage(1);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  }, [accessToken, user]);

  const loadMore = useCallback(async () => {
    if (!accessToken || !user || notifications.length >= total) return;

    const nextPage = page + 1;

    try {
      const response = await getNotifications(nextPage, 20);

      setNotifications((previous) => {
        const existingIds = new Set(previous.map((item) => item.id));

        return [...previous, ...response.notifications.filter((item) => !existingIds.has(item.id))];
      });

      setPage(nextPage);
    } catch (error) {
      console.error('Failed to load more notifications:', error);
    }
  }, [accessToken, user, notifications.length, total, page]);

  const markAsRead = useCallback(
    async (id: string) => {
      try {
        const updated = await markNotificationAsRead(id);

        const existing = notifications.find((item) => item.id === id);

        setNotifications((previous) => previous.map((item) => (item.id === id ? updated : item)));

        if (existing && !existing.isRead && updated.isRead) {
          setUnreadCount((count) => Math.max(0, count - 1));
        }
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
        throw error;
      }
    },
    [notifications]
  );

  const markAllAsRead = useCallback(async () => {
    try {
      await markAllNotificationsAsRead();

      setNotifications((previous) => previous.map((item) => ({ ...item, isRead: true })));

      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      throw error;
    }
  }, []);

  const removeNotification = useCallback(
    async (id: string) => {
      try {
        const notification = notifications.find((item) => item.id === id);

        await deleteNotification(id);

        setNotifications((previous) => previous.filter((item) => item.id !== id));

        setTotal((count) => Math.max(0, count - 1));

        if (notification && !notification.isRead) {
          setUnreadCount((count) => Math.max(0, count - 1));
        }
      } catch (error) {
        console.error('Failed to delete notification:', error);
        throw error;
      }
    },
    [notifications]
  );

  useEffect(() => {
    if (!accessToken || !user) return;

    let active = true;

    const loadInitialNotifications = async () => {
      try {
        const [listResponse, count] = await Promise.all([
          getNotifications(1, 20),
          getUnreadCount(),
        ]);

        if (!active) return;

        setNotifications(listResponse.notifications);
        setTotal(listResponse.total);
        setUnreadCount(count);
        setPage(1);
      } catch (error) {
        console.error('Failed to load notifications:', error);
      }
    };

    void loadInitialNotifications();

    const socket = createNotificationSocket(accessToken);

    socket.on('connect', () => {
      console.log('Notification Socket connected:', socket.id);
    });

    socket.on('notification:new', (notification: Notification) => {
      if (!active) return;

      setNotifications((previous) => {
        if (previous.some((item) => item.id === notification.id)) {
          return previous;
        }

        return [notification, ...previous];
      });

      setTotal((count) => count + 1);

      if (!notification.isRead) {
        setUnreadCount((count) => count + 1);
      }
    });

    socket.on('connect_error', (error: Error) => {
      console.error('Notification Socket connection failed:', error.message);
    });

    socket.connect();

    return () => {
      active = false;
      socket.disconnect();
      socket.removeAllListeners();
    };
  }, [accessToken, user]);

  return (
    <NotificationContext.Provider
      value={{
        notifications: accessToken && user ? notifications : [],
        unreadCount: accessToken && user ? unreadCount : 0,
        total: accessToken && user ? total : 0,
        loadMore,
        markAsRead,
        markAllAsRead,
        removeNotification,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
