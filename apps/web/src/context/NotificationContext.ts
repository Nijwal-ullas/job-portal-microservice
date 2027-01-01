import { createContext } from 'react';
import type { Notification } from '../services/notificationService';

export interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  total: number;
  activeConversationId: string | null;
  setActiveConversationId: (conversationId: string | null) => void;
  loadMore: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  markConversationAsRead: (conversationId: string) => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  unreadMessageCount: number;
  refreshMessageUnreadCount: () => Promise<void>;
}

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);
