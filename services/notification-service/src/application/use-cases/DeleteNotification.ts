import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';

export class DeleteNotification {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(notificationId: string, userId: string): Promise<void> {
    if (!notificationId || !userId) {
      throw new Error('Notification ID and user ID are required');
    }

    const deleted = await this.notificationRepository.delete(notificationId, userId);

    if (!deleted) {
      throw new Error('Notification not found');
    }
  }
}
