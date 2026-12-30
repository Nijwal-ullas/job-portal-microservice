import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DeleteNotification } from '../../src/application/use-cases/DeleteNotification.js';
import type { NotificationRepository } from '../../src/domain/repositories/NotificationRepository.js';

describe('DeleteNotification', () => {
  let repository: NotificationRepository;
  let useCase: DeleteNotification;

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findByUser: vi.fn(),
      countUnread: vi.fn(),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn(),
      delete: vi.fn().mockResolvedValue(true),
    };

    useCase = new DeleteNotification(repository);
  });

  it('should delete a notification successfully', async () => {
    await expect(useCase.execute('notification-123', 'user-123')).resolves.toBeUndefined();

    expect(repository.delete).toHaveBeenCalledWith('notification-123', 'user-123');
    expect(repository.delete).toHaveBeenCalledTimes(1);
  });

  it('should reject when notificationId is missing', async () => {
    await expect(useCase.execute('', 'user-123')).rejects.toThrow(
      'Notification ID and user ID are required'
    );

    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('should reject when userId is missing', async () => {
    await expect(useCase.execute('notification-123', '')).rejects.toThrow(
      'Notification ID and user ID are required'
    );

    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('should reject whitespace-only notification IDs', async () => {
    await expect(useCase.execute('   ', 'user-123')).rejects.toThrow(
      'Notification ID and user ID are required'
    );

    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('should reject whitespace-only user IDs', async () => {
    await expect(useCase.execute('notification-123', '   ')).rejects.toThrow(
      'Notification ID and user ID are required'
    );

    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('should trim IDs before calling the repository', async () => {
    await useCase.execute(' notification-123 ', ' user-123 ');

    expect(repository.delete).toHaveBeenCalledWith('notification-123', 'user-123');
  });

  it('should throw when notification does not exist', async () => {
    vi.mocked(repository.delete).mockResolvedValue(false);

    await expect(useCase.execute('notification-123', 'user-123')).rejects.toThrow(
      'Notification not found'
    );
  });

  it('should throw when notification belongs to another user', async () => {
    vi.mocked(repository.delete).mockResolvedValue(false);

    await expect(useCase.execute('notification-123', 'another-user')).rejects.toThrow(
      'Notification not found'
    );

    expect(repository.delete).toHaveBeenCalledWith('notification-123', 'another-user');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.delete).mockRejectedValue(new Error('Database connection failed'));

    await expect(useCase.execute('notification-123', 'user-123')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
