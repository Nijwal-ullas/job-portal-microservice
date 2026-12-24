import { createContext } from 'react';
import type { Notification } from '../services/notificationService';

export interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  total: number;
  loadMore: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);
