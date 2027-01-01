import type { MessageRepository } from '../../domain/repositories/MessageRepository.js';
import { Message, type MessageStatus } from '../../domain/entities/Message.js';
import { MessageModel } from '../database/MessageModel.js';

export class MongoMessageRepository implements MessageRepository {
  async create(message: Message): Promise<Message> {
    const document = await MessageModel.create({
      conversationId: message.conversationId,
      applicationId: message.applicationId,
      senderId: message.senderId,
      receiverId: message.receiverId,
      content: message.content,
      status: message.status,
      readAt: message.readAt,
    });

    return this.toDomain(document);
  }

  async findById(messageId: string): Promise<Message | null> {
    const document = await MessageModel.findById(messageId);

    return document ? this.toDomain(document) : null;
  }

  async findByConversationId(
    conversationId: string,
    limit: number,
    before?: Date
  ): Promise<Message[]> {
    const filter: {
      conversationId: string;
      createdAt?: { $lt: Date };
    } = { conversationId };

    if (before) {
      filter.createdAt = { $lt: before };
    }

    const documents = await MessageModel.find(filter).sort({ createdAt: -1 }).limit(limit);

    return documents.map((document) => this.toDomain(document)).reverse();
  }

  async markAsRead(conversationId: string, receiverId: string): Promise<number> {
    const result = await MessageModel.updateMany(
      {
        conversationId,
        receiverId,
        status: { $in: ['SENT', 'DELIVERED'] },
      },
      {
        $set: {
          status: 'READ',
          readAt: new Date(),
        },
      }
    );

    return result.modifiedCount;
  }

  async updateStatus(messageId: string, status: 'DELIVERED' | 'READ'): Promise<Message | null> {
    const update: Record<string, unknown> = { status };

    if (status === 'READ') {
      update.readAt = new Date();
    }

    const document = await MessageModel.findByIdAndUpdate(
      messageId,
      { $set: update },
      { new: true }
    );

    return document ? this.toDomain(document) : null;
  }

  async countUnreadByConversation(conversationId: string, receiverId: string): Promise<number> {
    return MessageModel.countDocuments({
      conversationId,
      receiverId,
      status: { $in: ['SENT', 'DELIVERED'] },
    });
  }

  private toDomain(document: {
    _id: { toString(): string };
    conversationId: string;
    applicationId: string;
    senderId: string;
    receiverId: string;
    content: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    readAt?: Date;
  }): Message {
    return new Message({
      id: document._id.toString(),
      conversationId: document.conversationId,
      applicationId: document.applicationId,
      senderId: document.senderId,
      receiverId: document.receiverId,
      content: document.content,
      status: document.status as MessageStatus,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      readAt: document.readAt,
    });
  }
}
