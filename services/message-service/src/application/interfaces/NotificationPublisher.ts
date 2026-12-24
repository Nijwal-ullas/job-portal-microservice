export interface NotificationMessage {
  userId: string;
  senderId: string;
  title: string;
  message: string;
  type: 'MESSAGE_RECEIVED';
  referenceType: 'CONVERSATION';
  referenceId: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationPublisher {
  publish(eventId: string, notifications: NotificationMessage[]): Promise<void>;
}
