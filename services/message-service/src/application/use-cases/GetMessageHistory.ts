import type { MessageRepository } from '../../domain/repositories/MessageRepository.js';
import type { ConversationRepository } from '../../domain/repositories/ConversationRepository.js';
import type { Message } from '../../domain/entities/Message.js';

import { MessageError } from '../errors/MessageError.js';

interface GetMessageHistoryInput {
  conversationId: string;
  userId: string;
  limit?: number;
  before?: Date;
}

interface GetMessageHistoryResult {
  messages: Message[];
  hasMore: boolean;
}

export class GetMessageHistory {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly conversationRepository: ConversationRepository
  ) {}

  async execute(input: GetMessageHistoryInput): Promise<GetMessageHistoryResult> {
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
      throw new MessageError('You are not authorized to view these messages', 403);
    }

    const limit = Math.min(Math.max(input.limit ?? 30, 1), 100);

    const messages = await this.messageRepository.findByConversationId(
      conversationId,
      limit + 1,
      input.before
    );

    const hasMore = messages.length > limit;

    if (hasMore) {
      messages.shift();
    }

    return {
      messages,
      hasMore,
    };
  }
}
