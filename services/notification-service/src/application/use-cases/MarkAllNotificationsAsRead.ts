import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';

export class MarkAllNotificationsAsRead {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(userId: string): Promise<void> {
    if (!userId) {
      throw new Error('User ID is required');
    }

    await this.notificationRepository.markAllAsRead(userId);
  }
}
