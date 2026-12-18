import type { ConversationRepository } from '../../domain/repositories/ConversationRepository.js';
import { Conversation, type ConversationStatus } from '../../domain/entities/Conversation.js';
import { ConversationModel } from '../database/ConversationModel.js';

export class MongoConversationRepository implements ConversationRepository {
  async create(conversation: Conversation): Promise<Conversation> {
    const document = await ConversationModel.create({
      applicationId: conversation.applicationId,
      jobId: conversation.jobId,
      workerId: conversation.workerId,
      recruiterId: conversation.recruiterId,
      lastMessage: conversation.lastMessage,
      lastMessageAt: conversation.lastMessageAt,
      status: conversation.status,
    });

    return this.toDomain(document);
  }

  async findById(conversationId: string): Promise<Conversation | null> {
    const document = await ConversationModel.findById(conversationId);

    return document ? this.toDomain(document) : null;
  }

  async findByApplicationId(applicationId: string): Promise<Conversation | null> {
    const document = await ConversationModel.findOne({ applicationId });

    return document ? this.toDomain(document) : null;
  }

  async findByParticipants(workerId: string, recruiterId: string): Promise<Conversation | null> {
    const document = await ConversationModel.findOne({
      workerId,
      recruiterId,
    }).sort({ lastMessageAt: -1, updatedAt: -1 });

    return document ? this.toDomain(document) : null;
  }

  async findByParticipantId(userId: string): Promise<Conversation[]> {
    const documents = await ConversationModel.find({
      $or: [{ workerId: userId }, { recruiterId: userId }],
    }).sort({ lastMessageAt: -1, updatedAt: -1 });

    return documents.map((document) => this.toDomain(document));
  }

  async update(conversation: Conversation): Promise<Conversation> {
    const document = await ConversationModel.findByIdAndUpdate(
      conversation.id,
      {
        $set: {
          lastMessage: conversation.lastMessage,
          lastMessageAt: conversation.lastMessageAt,
          status: conversation.status,
        },
      },
      { new: true, runValidators: true }
    );

    if (!document) {
      throw new Error('Conversation not found');
    }

    return this.toDomain(document);
  }

  private toDomain(document: {
    _id: { toString(): string };
    applicationId: string;
    jobId: string;
    workerId: string;
    recruiterId: string;
    lastMessage?: string;
    lastMessageAt?: Date;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }): Conversation {
    return new Conversation({
      id: document._id.toString(),
      applicationId: document.applicationId,
      jobId: document.jobId,
      workerId: document.workerId,
      recruiterId: document.recruiterId,
      lastMessage: document.lastMessage,
      lastMessageAt: document.lastMessageAt,
      status: document.status as ConversationStatus,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });
  }
}
