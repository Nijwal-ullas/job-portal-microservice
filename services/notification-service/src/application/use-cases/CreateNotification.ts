import type { Notification } from '../../domain/entities/Notification.js';
import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';
import { NotificationError } from '../errors/NotificationError.js';

export type CreateNotificationInput = Omit<Notification, 'id' | 'createdAt' | 'updatedAt'>;

export class CreateNotification {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(input: CreateNotificationInput): Promise<Notification> {
    const eventId = input.eventId?.trim();
    const userId = input.userId?.trim();
    const title = input.title?.trim();
    const message = input.message?.trim();

    if (!eventId || !userId) {
      throw new NotificationError('Event ID and user ID are required', 400);
    }

    if (!title || !message) {
      throw new NotificationError('Notification title and message are required', 400);
    }

    return this.notificationRepository.create({
      ...input,
      eventId,
      userId,
      title,
      message,
    });
  }
}
