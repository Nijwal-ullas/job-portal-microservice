import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';

export class GetNotifications {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(userId: string, page = 1, limit = 20) {
    if (!userId) {
      throw new Error('User ID is required');
    }

    return this.notificationRepository.findByUser(userId, page, limit);
  }
}
