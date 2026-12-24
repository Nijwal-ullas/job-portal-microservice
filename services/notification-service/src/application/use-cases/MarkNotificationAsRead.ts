import type { Notification } from '../../domain/entities/Notification.js';
import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';

export class MarkNotificationAsRead {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(notificationId: string, userId: string): Promise<Notification> {
    if (!notificationId || !userId) {
      throw new Error('Notification ID and user ID are required');
    }

    const notification = await this.notificationRepository.markAsRead(notificationId, userId);

    if (!notification) {
      throw new Error('Notification not found');
    }

    return notification;
  }
}
