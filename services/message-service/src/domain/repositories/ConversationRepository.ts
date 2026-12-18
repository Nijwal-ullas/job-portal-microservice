import type { Conversation } from '../entities/Conversation.js';

export interface ConversationRepository {
  create(conversation: Conversation): Promise<Conversation>;

  findById(conversationId: string): Promise<Conversation | null>;

  findByApplicationId(applicationId: string): Promise<Conversation | null>;

  findByParticipants(workerId: string, recruiterId: string): Promise<Conversation | null>;

  findByParticipantId(userId: string): Promise<Conversation[]>;

  update(conversation: Conversation): Promise<Conversation>;
}
