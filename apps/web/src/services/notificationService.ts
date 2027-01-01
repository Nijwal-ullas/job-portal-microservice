import api from './api';

export type NotificationType =
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_STATUS_CHANGED'
  | 'NEW_APPLICATION'
  | 'MESSAGE_RECEIVED'
  | 'RECRUITER_APPROVAL_REQUESTED'
  | 'RECRUITER_APPROVED'
  | 'RECRUITER_REJECTED';

export type NotificationReferenceType = 'APPLICATION' | 'CONVERSATION' | 'RECRUITER_PROFILE';

export interface Notification {
  id: string;
  eventId: string;
  userId: string;
  senderId?: string;
  title: string;
  message: string;
  type: NotificationType;
  referenceType?: NotificationReferenceType;
  referenceId?: string;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  notifications: Notification[];
  total: number;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const getNotifications = async (page = 1, limit = 20): Promise<NotificationListResponse> => {
  const response = await api.get<ApiResponse<NotificationListResponse>>('/notifications', {
    params: { page, limit },
  });

  return response.data.data;
};

export const getUnreadCount = async (): Promise<number> => {
  const response = await api.get<ApiResponse<{ unreadCount: number }>>(
    '/notifications/unread-count'
  );

  return response.data.data.unreadCount;
};

export const markNotificationAsRead = async (notificationId: string): Promise<Notification> => {
  const response = await api.patch<ApiResponse<Notification>>(
    `/notifications/${notificationId}/read`
  );

  return response.data.data;
};

export const markAllNotificationsAsRead = async (): Promise<void> => {
  await api.patch('/notifications/read-all');
};

export const deleteNotification = async (notificationId: string): Promise<void> => {
  await api.delete(`/notifications/${notificationId}`);
};

export const markConversationMessagesAsRead = async (conversationId: string): Promise<number> => {
  const response = await api.patch<ApiResponse<{ modifiedCount: number }>>(
    `/notifications/conversations/${conversationId}/read`
  );

  return response.data.data.modifiedCount;
};
