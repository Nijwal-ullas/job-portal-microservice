import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';

export class GetUnreadCount {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(userId: string): Promise<number> {
    if (!userId) {
      throw new Error('User ID is required');
    }

    return this.notificationRepository.countUnread(userId);
  }
}
