import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MarkNotificationAsRead } from '../../src/application/use-cases/MarkNotificationAsRead.js';
import type { Notification } from '../../src/domain/entities/Notification.js';
import type { NotificationRepository } from '../../src/domain/repositories/NotificationRepository.js';

describe('MarkNotificationAsRead', () => {
  let repository: NotificationRepository;
  let useCase: MarkNotificationAsRead;

  const notification: Notification = {
    id: 'notification-123',
    eventId: 'event-123',
    userId: 'user-123',
    title: 'New application',
    message: 'Someone applied for your job.',
    type: 'NEW_APPLICATION',
    isRead: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findByUser: vi.fn(),
      countUnread: vi.fn(),
      markAsRead: vi.fn().mockResolvedValue(notification),
      markAllAsRead: vi.fn(),
      delete: vi.fn(),
    };

    useCase = new MarkNotificationAsRead(repository);
  });

  it('should mark a notification as read successfully', async () => {
    const result = await useCase.execute('notification-123', 'user-123');

    expect(result).toEqual(notification);
    expect(result.isRead).toBe(true);
    expect(repository.markAsRead).toHaveBeenCalledWith('notification-123', 'user-123');
  });

  it('should reject when notificationId is missing', async () => {
    await expect(useCase.execute('', 'user-123')).rejects.toThrow(
      'Notification ID and user ID are required'
    );

    expect(repository.markAsRead).not.toHaveBeenCalled();
  });

  it('should reject when userId is missing', async () => {
    await expect(useCase.execute('notification-123', '')).rejects.toThrow(
      'Notification ID and user ID are required'
    );

    expect(repository.markAsRead).not.toHaveBeenCalled();
  });

  it('should reject whitespace-only notification IDs', async () => {
    await expect(useCase.execute('   ', 'user-123')).rejects.toThrow(
      'Notification ID and user ID are required'
    );

    expect(repository.markAsRead).not.toHaveBeenCalled();
  });

  it('should reject whitespace-only user IDs', async () => {
    await expect(useCase.execute('notification-123', '   ')).rejects.toThrow(
      'Notification ID and user ID are required'
    );

    expect(repository.markAsRead).not.toHaveBeenCalled();
  });

  it('should trim IDs before calling the repository', async () => {
    await useCase.execute(' notification-123 ', ' user-123 ');

    expect(repository.markAsRead).toHaveBeenCalledWith('notification-123', 'user-123');
  });

  it('should throw when notification does not exist', async () => {
    vi.mocked(repository.markAsRead).mockResolvedValue(null);

    await expect(useCase.execute('notification-123', 'user-123')).rejects.toThrow(
      'Notification not found'
    );
  });

  it('should throw when notification belongs to another user', async () => {
    vi.mocked(repository.markAsRead).mockResolvedValue(null);

    await expect(useCase.execute('notification-123', 'another-user')).rejects.toThrow(
      'Notification not found'
    );

    expect(repository.markAsRead).toHaveBeenCalledWith('notification-123', 'another-user');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.markAsRead).mockRejectedValue(new Error('Database connection failed'));

    await expect(useCase.execute('notification-123', 'user-123')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
