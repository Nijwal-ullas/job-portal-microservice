import type { Notification } from '../../domain/entities/Notification.js';
import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';
import { NotificationError } from '../errors/NotificationError.js';

export class MarkNotificationAsRead {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(notificationId: string, userId: string): Promise<Notification> {
    const normalizedNotificationId = notificationId?.trim();
    const normalizedUserId = userId?.trim();

    if (!normalizedNotificationId || !normalizedUserId) {
      throw new NotificationError('Notification ID and user ID are required', 400);
    }

    const notification = await this.notificationRepository.markAsRead(
      normalizedNotificationId,
      normalizedUserId
    );

    if (!notification) {
      throw new NotificationError('Notification not found', 404);
    }

    return notification;
  }
}
