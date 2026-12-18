import type { MessageRepository } from '../../domain/repositories/MessageRepository.js';
import type { ConversationRepository } from '../../domain/repositories/ConversationRepository.js';

import { Message } from '../../domain/entities/Message.js';
import { MessageError } from '../errors/MessageError.js';

interface SendMessageInput {
  conversationId: string;
  senderId: string;
  content: string;
}

export class SendMessage {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly conversationRepository: ConversationRepository
  ) {}

  async execute(input: SendMessageInput): Promise<Message> {
    const { conversationId, senderId } = input;
    const content = input.content?.trim();

    if (!conversationId?.trim() || !senderId?.trim() || !content) {
      throw new MessageError('Conversation ID and message content are required', 400);
    }

    if (content.length > 5000) {
      throw new MessageError('Message cannot exceed 5000 characters', 400);
    }

    const conversation = await this.conversationRepository.findById(conversationId);

    if (!conversation) {
      throw new MessageError('Conversation not found', 404);
    }

    if (conversation.status !== 'ACTIVE') {
      throw new MessageError('This conversation is closed', 403);
    }

    const isWorker = conversation.workerId === senderId;
    const isRecruiter = conversation.recruiterId === senderId;

    if (!isWorker && !isRecruiter) {
      throw new MessageError('You are not authorized to send messages in this conversation', 403);
    }

    const receiverId = isWorker ? conversation.recruiterId : conversation.workerId;

    const message = Message.create({
      conversationId,
      applicationId: conversation.applicationId,
      senderId,
      receiverId,
      content,
    });

    const savedMessage = await this.messageRepository.create(message);

    conversation.updateLastMessage(content, savedMessage.createdAt);

    await this.conversationRepository.update(conversation);

    return savedMessage;
  }
}
