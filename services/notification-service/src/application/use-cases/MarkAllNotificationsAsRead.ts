import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';
import { NotificationError } from '../errors/NotificationError.js';

export class MarkAllNotificationsAsRead {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(userId: string): Promise<void> {
    const normalizedUserId = userId?.trim();

    if (!normalizedUserId) {
      throw new NotificationError('User ID is required', 400);
    }

    await this.notificationRepository.markAllAsRead(normalizedUserId);
  }
}
