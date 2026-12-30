import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';
import { NotificationError } from '../errors/NotificationError.js';

export class GetUnreadCount {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(userId: string): Promise<number> {
    const normalizedUserId = userId?.trim();

    if (!normalizedUserId) {
      throw new NotificationError('User ID is required', 400);
    }

    return this.notificationRepository.countUnread(normalizedUserId);
  }
}
