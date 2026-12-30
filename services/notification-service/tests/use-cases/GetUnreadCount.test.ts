import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GetUnreadCount } from '../../src/application/use-cases/GetUnreadCount.js';
import type { NotificationRepository } from '../../src/domain/repositories/NotificationRepository.js';

describe('GetUnreadCount', () => {
  let repository: NotificationRepository;
  let useCase: GetUnreadCount;

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findByUser: vi.fn(),
      countUnread: vi.fn().mockResolvedValue(5),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn(),
      delete: vi.fn(),
    };

    useCase = new GetUnreadCount(repository);
  });

  it('should return the correct unread notification count', async () => {
    const result = await useCase.execute('user-123');

    expect(result).toBe(5);
    expect(repository.countUnread).toHaveBeenCalledWith('user-123');
  });

  it('should return zero when the user has no unread notifications', async () => {
    vi.mocked(repository.countUnread).mockResolvedValue(0);

    const result = await useCase.execute('user-123');

    expect(result).toBe(0);
  });

  it('should reject when userId is missing', async () => {
    await expect(useCase.execute('')).rejects.toThrow('User ID is required');

    expect(repository.countUnread).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only user ID', async () => {
    await expect(useCase.execute('   ')).rejects.toThrow('User ID is required');

    expect(repository.countUnread).not.toHaveBeenCalled();
  });

  it('should trim the user ID before calling the repository', async () => {
    await useCase.execute(' user-123 ');

    expect(repository.countUnread).toHaveBeenCalledWith('user-123');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.countUnread).mockRejectedValue(new Error('Database connection failed'));

    await expect(useCase.execute('user-123')).rejects.toThrow('Database connection failed');
  });
});
