import type { MessageRepository } from '../../domain/repositories/MessageRepository.js';
import type { ConversationRepository } from '../../domain/repositories/ConversationRepository.js';

import { MessageError } from '../errors/MessageError.js';

interface MarkMessagesAsReadInput {
  conversationId: string;
  userId: string;
}

interface MarkMessagesAsReadResult {
  modifiedCount: number;
}

export class MarkMessagesAsRead {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly conversationRepository: ConversationRepository
  ) {}

  async execute(input: MarkMessagesAsReadInput): Promise<MarkMessagesAsReadResult> {
    const { conversationId, userId } = input;

    if (!conversationId?.trim() || !userId?.trim()) {
      throw new MessageError('Conversation ID and user ID are required', 400);
    }

    const conversation = await this.conversationRepository.findById(conversationId);

    if (!conversation) {
      throw new MessageError('Conversation not found', 404);
    }

    const isParticipant = conversation.workerId === userId || conversation.recruiterId === userId;

    if (!isParticipant) {
      throw new MessageError('You are not authorized to access this conversation', 403);
    }

    const modifiedCount = await this.messageRepository.markAsRead(conversationId, userId);

    return { modifiedCount };
  }
}
