import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetNotifications } from '../../src/application/use-cases/GetNotifications.js';
import type { NotificationRepository } from '../../src/domain/repositories/NotificationRepository.js';

describe('GetNotifications', () => {
  let repository: NotificationRepository;
  let useCase: GetNotifications;

  const notifications = {
    notifications: [
      {
        id: 'notification-1',
        eventId: 'event-1',
        userId: 'user-123',
        title: 'New application',
        message: 'Someone applied for your job.',
        type: 'NEW_APPLICATION' as const,
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    total: 1,
  };

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findByUser: vi.fn().mockResolvedValue(notifications),
      countUnread: vi.fn(),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn(),
      delete: vi.fn(),
    };

    useCase = new GetNotifications(repository);
  });

  it('should return notifications for the specified user', async () => {
    const result = await useCase.execute('user-123');

    expect(result).toEqual(notifications);
    expect(repository.findByUser).toHaveBeenCalledWith('user-123', 1, 20);
  });

  it('should use default pagination when page and limit are omitted', async () => {
    await useCase.execute('user-123');

    expect(repository.findByUser).toHaveBeenCalledWith('user-123', 1, 20);
  });

  it('should accept custom pagination values', async () => {
    await useCase.execute('user-123', 2, 10);

    expect(repository.findByUser).toHaveBeenCalledWith('user-123', 2, 10);
  });

  it('should reject when userId is missing', async () => {
    await expect(useCase.execute('')).rejects.toThrow('User ID is required');

    expect(repository.findByUser).not.toHaveBeenCalled();
  });

  it('should return an empty result when the user has no notifications', async () => {
    const emptyResult = { notifications: [], total: 0 };
    vi.mocked(repository.findByUser).mockResolvedValue(emptyResult);

    const result = await useCase.execute('user-123');

    expect(result).toEqual(emptyResult);
  });

  it('should reject a whitespace-only user ID', async () => {
    await expect(useCase.execute('   ')).rejects.toThrow('User ID is required');

    expect(repository.findByUser).not.toHaveBeenCalled();
  });

  it('should reject an invalid page number', async () => {
    await expect(useCase.execute('user-123', 0, 20)).rejects.toThrow(
      'Page must be a positive integer'
    );

    expect(repository.findByUser).not.toHaveBeenCalled();
  });

  it('should reject a fractional page number', async () => {
    await expect(useCase.execute('user-123', 1.5, 20)).rejects.toThrow(
      'Page must be a positive integer'
    );

    expect(repository.findByUser).not.toHaveBeenCalled();
  });

  it('should reject a limit greater than 100', async () => {
    await expect(useCase.execute('user-123', 1, 101)).rejects.toThrow(
      'Limit must be an integer between 1 and 100'
    );

    expect(repository.findByUser).not.toHaveBeenCalled();
  });

  it('should reject a zero limit', async () => {
    await expect(useCase.execute('user-123', 1, 0)).rejects.toThrow(
      'Limit must be an integer between 1 and 100'
    );

    expect(repository.findByUser).not.toHaveBeenCalled();
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.findByUser).mockRejectedValue(new Error('Database connection failed'));

    await expect(useCase.execute('user-123')).rejects.toThrow('Database connection failed');
  });
});
