import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';
import { NotificationError } from '../errors/NotificationError.js';

export class GetNotifications {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(userId: string, page = 1, limit = 20) {
    const normalizedUserId = userId?.trim();

    if (!normalizedUserId) {
      throw new NotificationError('User ID is required', 400);
    }

    if (!Number.isInteger(page) || page < 1) {
      throw new NotificationError('Page must be a positive integer', 400);
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new NotificationError('Limit must be an integer between 1 and 100', 400);
    }

    return this.notificationRepository.findByUser(normalizedUserId, page, limit);
  }
}
