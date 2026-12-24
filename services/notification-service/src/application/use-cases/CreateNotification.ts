import type { Notification } from '../../domain/entities/Notification.js';
import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';

export type CreateNotificationInput = Omit<Notification, 'id' | 'createdAt' | 'updatedAt'>;

export class CreateNotification {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(input: CreateNotificationInput): Promise<Notification> {
    if (!input.eventId || !input.userId) {
      throw new Error('Event ID and user ID are required');
    }

    if (!input.title.trim() || !input.message.trim()) {
      throw new Error('Notification title and message are required');
    }

    return this.notificationRepository.create(input);
  }
}
