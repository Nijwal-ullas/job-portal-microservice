import type { Notification } from '../entities/Notification.js';

export interface NotificationRepository {
  create(notification: Omit<Notification, 'id' | 'createdAt' | 'updatedAt'>): Promise<Notification>;
  findByUser(
    userId: string,
    page: number,
    limit: number
  ): Promise<{ notifications: Notification[]; total: number }>;
  countUnread(userId: string): Promise<number>;
  markAsRead(id: string, userId: string): Promise<Notification | null>;
  markAllAsRead(userId: string): Promise<void>;
  delete(id: string, userId: string): Promise<boolean>;
  markConversationMessagesAsRead(conversationId: string, userId: string): Promise<number>;
}
