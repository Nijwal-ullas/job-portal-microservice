import type { Message } from '../entities/Message.js';

export interface MessageRepository {
  create(message: Message): Promise<Message>;
  findById(messageId: string): Promise<Message | null>;
  findByConversationId(conversationId: string, limit: number, before?: Date): Promise<Message[]>;
  markAsRead(conversationId: string, receiverId: string): Promise<number>;
  updateStatus(messageId: string, status: 'DELIVERED' | 'READ'): Promise<Message | null>;
  countUnreadByConversation(conversationId: string, receiverId: string): Promise<number>;
}
