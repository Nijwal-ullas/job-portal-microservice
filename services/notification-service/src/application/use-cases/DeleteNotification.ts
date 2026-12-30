import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';
import { NotificationError } from '../errors/NotificationError.js';

export class DeleteNotification {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(notificationId: string, userId: string): Promise<void> {
    const normalizedNotificationId = notificationId?.trim();
    const normalizedUserId = userId?.trim();

    if (!normalizedNotificationId || !normalizedUserId) {
      throw new NotificationError('Notification ID and user ID are required', 400);
    }

    const deleted = await this.notificationRepository.delete(
      normalizedNotificationId,
      normalizedUserId
    );

    if (!deleted) {
      throw new NotificationError('Notification not found', 404);
    }
  }
}
