import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';
import { NotificationError } from '../errors/NotificationError.js';

export class MarkConversationMessagesAsRead {
  constructor(private readonly notificationRepository: NotificationRepository) {}

  async execute(conversationId: string, userId: string): Promise<number> {
    const normalizedConversationId = conversationId?.trim();
    const normalizedUserId = userId?.trim();

    if (!normalizedConversationId || !normalizedUserId) {
      throw new NotificationError('Conversation ID and user ID are required', 400);
    }

    return this.notificationRepository.markConversationMessagesAsRead(
      normalizedConversationId,
      normalizedUserId
    );
  }
}
