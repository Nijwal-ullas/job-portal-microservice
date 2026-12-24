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
  createdAt: Date;
  updatedAt: Date;
}
