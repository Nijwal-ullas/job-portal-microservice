export interface NotificationMessage {
  userId: string;
  senderId?: string;
  title: string;
  message: string;
  type: 'RECRUITER_APPROVAL_REQUESTED' | 'RECRUITER_APPROVED' | 'RECRUITER_REJECTED';
  referenceType: 'RECRUITER_PROFILE';
  referenceId: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationPublisher {
  publish(eventId: string, notifications: NotificationMessage[]): Promise<void>;
}
