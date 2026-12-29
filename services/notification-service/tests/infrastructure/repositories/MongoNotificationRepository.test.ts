import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/infrastructure/database/NotificationModel.js', () => ({
  NotificationModel: {
    findOneAndUpdate: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
    updateMany: vi.fn(),
    deleteOne: vi.fn(),
  },
}));

import { NotificationModel } from '../../../src/infrastructure/database/NotificationModel.js';
import { MongoNotificationRepository } from '../../../src/infrastructure/repositories/MongoNotificationRepository.js';

describe('MongoNotificationRepository', () => {
  let repository: MongoNotificationRepository;

  const mockDocument = {
    _id: 'notification-123',
    eventId: 'event-123',
    userId: 'user-123',
    senderId: 'sender-123',
    title: 'New application',
    message: 'Your application was submitted',
    type: 'APPLICATION_SUBMITTED' as const,
    referenceType: 'APPLICATION' as const,
    referenceId: 'application-123',
    isRead: false,
    metadata: { jobTitle: 'Developer' },
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new MongoNotificationRepository();
  });

  describe('create', () => {
    it('should create a notification using upsert', async () => {
      vi.mocked(NotificationModel.findOneAndUpdate).mockResolvedValue(mockDocument as never);

      const result = await repository.create({
        eventId: 'event-123',
        userId: 'user-123',
        senderId: 'sender-123',
        title: 'New application',
        message: 'Your application was submitted',
        type: 'APPLICATION_SUBMITTED',
        referenceType: 'APPLICATION',
        referenceId: 'application-123',
        isRead: false,
        metadata: { jobTitle: 'Developer' },
      });

      expect(NotificationModel.findOneAndUpdate).toHaveBeenCalledWith(
        {
          userId: 'user-123',
          eventId: 'event-123',
        },
        {
          $setOnInsert: expect.objectContaining({
            userId: 'user-123',
            eventId: 'event-123',
          }),
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        }
      );

      expect(result.id).toBe('notification-123');
    });

    it('should return the existing notification for a duplicate event', async () => {
      vi.mocked(NotificationModel.findOneAndUpdate).mockResolvedValue(mockDocument as never);

      const result = await repository.create({
        eventId: 'event-123',
        userId: 'user-123',
        title: 'New application',
        message: 'Your application was submitted',
        type: 'APPLICATION_SUBMITTED',
        isRead: false,
      });

      expect(result.id).toBe('notification-123');
      expect(NotificationModel.findOneAndUpdate).toHaveBeenCalledTimes(1);
    });

    it('should throw when MongoDB does not return a document', async () => {
      vi.mocked(NotificationModel.findOneAndUpdate).mockResolvedValue(null);

      await expect(
        repository.create({
          eventId: 'event-123',
          userId: 'user-123',
          title: 'New application',
          message: 'Your application was submitted',
          type: 'APPLICATION_SUBMITTED',
          isRead: false,
        })
      ).rejects.toThrow('Failed to create notification');
    });
  });

  describe('findByUser', () => {
    it('should return notifications and total count', async () => {
      const leanMock = vi.fn().mockResolvedValue([mockDocument]);
      const limitMock = vi.fn().mockReturnValue({ lean: leanMock });
      const skipMock = vi.fn().mockReturnValue({ limit: limitMock });
      const sortMock = vi.fn().mockReturnValue({ skip: skipMock });

      vi.mocked(NotificationModel.find).mockReturnValue({
        sort: sortMock,
      } as never);

      vi.mocked(NotificationModel.countDocuments).mockResolvedValue(1 as never);

      const result = await repository.findByUser('user-123', 1, 10);

      expect(NotificationModel.find).toHaveBeenCalledWith({
        userId: 'user-123',
      });
      expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
      expect(skipMock).toHaveBeenCalledWith(0);
      expect(limitMock).toHaveBeenCalledWith(10);
      expect(result.total).toBe(1);
      expect(result.notifications[0].id).toBe('notification-123');
    });

    it('should clamp invalid page and limit values', async () => {
      const leanMock = vi.fn().mockResolvedValue([]);
      const limitMock = vi.fn().mockReturnValue({ lean: leanMock });
      const skipMock = vi.fn().mockReturnValue({ limit: limitMock });
      const sortMock = vi.fn().mockReturnValue({ skip: skipMock });

      vi.mocked(NotificationModel.find).mockReturnValue({
        sort: sortMock,
      } as never);

      vi.mocked(NotificationModel.countDocuments).mockResolvedValue(0 as never);

      await repository.findByUser('user-123', -5, 500);

      expect(skipMock).toHaveBeenCalledWith(0);
      expect(limitMock).toHaveBeenCalledWith(100);
    });

    it('should enforce a minimum limit of one', async () => {
      const leanMock = vi.fn().mockResolvedValue([]);
      const limitMock = vi.fn().mockReturnValue({ lean: leanMock });
      const skipMock = vi.fn().mockReturnValue({ limit: limitMock });
      const sortMock = vi.fn().mockReturnValue({ skip: skipMock });

      vi.mocked(NotificationModel.find).mockReturnValue({
        sort: sortMock,
      } as never);

      vi.mocked(NotificationModel.countDocuments).mockResolvedValue(0 as never);

      await repository.findByUser('user-123', 1, 0);

      expect(limitMock).toHaveBeenCalledWith(1);
    });
  });

  describe('countUnread', () => {
    it('should count only unread notifications for the user', async () => {
      vi.mocked(NotificationModel.countDocuments).mockResolvedValue(3 as never);

      const result = await repository.countUnread('user-123');

      expect(NotificationModel.countDocuments).toHaveBeenCalledWith({
        userId: 'user-123',
        isRead: false,
      });
      expect(result).toBe(3);
    });
  });

  describe('markAsRead', () => {
    it("should mark the user's notification as read", async () => {
      vi.mocked(NotificationModel.findOneAndUpdate).mockResolvedValue({
        ...mockDocument,
        isRead: true,
      } as never);

      const result = await repository.markAsRead('notification-123', 'user-123');

      expect(NotificationModel.findOneAndUpdate).toHaveBeenCalledWith(
        {
          _id: 'notification-123',
          userId: 'user-123',
        },
        {
          $set: { isRead: true },
        },
        { new: true }
      );

      expect(result?.isRead).toBe(true);
    });

    it('should return null when the notification does not belong to the user', async () => {
      vi.mocked(NotificationModel.findOneAndUpdate).mockResolvedValue(null);

      const result = await repository.markAsRead('notification-123', 'another-user');

      expect(result).toBeNull();
    });
  });

  describe('markAllAsRead', () => {
    it('should mark only the specified user unread notifications as read', async () => {
      vi.mocked(NotificationModel.updateMany).mockResolvedValue({
        modifiedCount: 2,
      } as never);

      await repository.markAllAsRead('user-123');

      expect(NotificationModel.updateMany).toHaveBeenCalledWith(
        {
          userId: 'user-123',
          isRead: false,
        },
        {
          $set: { isRead: true },
        }
      );
    });
  });

  describe('delete', () => {
    it('should return true when a notification is deleted', async () => {
      vi.mocked(NotificationModel.deleteOne).mockResolvedValue({
        deletedCount: 1,
      } as never);

      const result = await repository.delete('notification-123', 'user-123');

      expect(NotificationModel.deleteOne).toHaveBeenCalledWith({
        _id: 'notification-123',
        userId: 'user-123',
      });

      expect(result).toBe(true);
    });

    it('should return false when the notification is not owned by the user', async () => {
      vi.mocked(NotificationModel.deleteOne).mockResolvedValue({
        deletedCount: 0,
      } as never);

      const result = await repository.delete('notification-123', 'another-user');

      expect(result).toBe(false);
    });
  });
});
