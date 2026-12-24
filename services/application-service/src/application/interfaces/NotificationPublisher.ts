export interface NotificationMessage {
  userId: string;
  senderId?: string;
  title: string;
  message: string;
  type: 'APPLICATION_SUBMITTED' | 'NEW_APPLICATION' | 'APPLICATION_STATUS_CHANGED';
  referenceType: 'APPLICATION';
  referenceId: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationPublisher {
  publish(eventId: string, notifications: NotificationMessage[]): Promise<void>;
}
