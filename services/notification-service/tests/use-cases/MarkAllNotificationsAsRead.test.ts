import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MarkAllNotificationsAsRead } from '../../src/application/use-cases/MarkAllNotificationsAsRead.js';
import type { NotificationRepository } from '../../src/domain/repositories/NotificationRepository.js';

describe('MarkAllNotificationsAsRead', () => {
  let repository: NotificationRepository;
  let useCase: MarkAllNotificationsAsRead;

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findByUser: vi.fn(),
      countUnread: vi.fn(),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn(),
    };

    useCase = new MarkAllNotificationsAsRead(repository);
  });

  it('should mark all notifications as read successfully', async () => {
    await expect(useCase.execute('user-123')).resolves.toBeUndefined();

    expect(repository.markAllAsRead).toHaveBeenCalledWith('user-123');
    expect(repository.markAllAsRead).toHaveBeenCalledTimes(1);
  });

  it('should reject when userId is missing', async () => {
    await expect(useCase.execute('')).rejects.toThrow('User ID is required');

    expect(repository.markAllAsRead).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only user ID', async () => {
    await expect(useCase.execute('   ')).rejects.toThrow('User ID is required');

    expect(repository.markAllAsRead).not.toHaveBeenCalled();
  });

  it('should trim the user ID before calling the repository', async () => {
    await useCase.execute(' user-123 ');

    expect(repository.markAllAsRead).toHaveBeenCalledWith('user-123');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.markAllAsRead).mockRejectedValue(new Error('Database connection failed'));

    await expect(useCase.execute('user-123')).rejects.toThrow('Database connection failed');
  });
});
