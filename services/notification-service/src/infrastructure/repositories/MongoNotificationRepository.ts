import type { Notification } from '../../domain/entities/Notification.js';
import type { NotificationRepository } from '../../domain/repositories/NotificationRepository.js';
import { NotificationModel } from '../database/NotificationModel.js';

export class MongoNotificationRepository implements NotificationRepository {
  async create(
    notification: Omit<Notification, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Notification> {
    const created = await NotificationModel.findOneAndUpdate(
      {
        userId: notification.userId,
        eventId: notification.eventId,
      },
      {
        $setOnInsert: notification,
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    if (!created) {
      throw new Error('Failed to create notification');
    }

    return this.toEntity(created);
  }

  async findByUser(
    userId: string,
    page: number,
    limit: number
  ): Promise<{ notifications: Notification[]; total: number }> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));

    const [documents, total] = await Promise.all([
      NotificationModel.find({ userId })
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean(),
      NotificationModel.countDocuments({ userId }),
    ]);

    return {
      notifications: documents.map((document) => this.toEntity(document)),
      total,
    };
  }

  async countUnread(userId: string): Promise<number> {
    return NotificationModel.countDocuments({
      userId,
      isRead: false,
    });
  }

  async markAsRead(id: string, userId: string): Promise<Notification | null> {
    const document = await NotificationModel.findOneAndUpdate(
      { _id: id, userId },
      { $set: { isRead: true } },
      { new: true }
    );

    return document ? this.toEntity(document) : null;
  }

  async markAllAsRead(userId: string): Promise<void> {
    await NotificationModel.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
  }

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await NotificationModel.deleteOne({
      _id: id,
      userId,
    });

    return result.deletedCount > 0;
  }

  async markConversationMessagesAsRead(conversationId: string, userId: string): Promise<number> {
    const result = await NotificationModel.updateMany(
      {
        userId,
        type: 'MESSAGE_RECEIVED',
        referenceType: 'CONVERSATION',
        referenceId: conversationId,
        isRead: false,
      },
      {
        $set: { isRead: true },
      }
    );

    return result.modifiedCount;
  }

  private toEntity(document: {
    _id: unknown;
    eventId: string;
    userId: string;
    senderId?: string;
    title: string;
    message: string;
    type: Notification['type'];
    referenceType?: Notification['referenceType'];
    referenceId?: string;
    isRead: boolean;
    metadata?: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
  }): Notification {
    return {
      id: String(document._id),
      eventId: document.eventId,
      userId: document.userId,
      senderId: document.senderId,
      title: document.title,
      message: document.message,
      type: document.type,
      referenceType: document.referenceType,
      referenceId: document.referenceId,
      isRead: document.isRead,
      metadata: document.metadata,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
  }
}
