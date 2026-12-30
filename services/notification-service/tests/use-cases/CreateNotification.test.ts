import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateNotification } from '../../src/application/use-cases/CreateNotification.js';
import type { Notification } from '../../src/domain/entities/Notification.js';
import type { NotificationRepository } from '../../src/domain/repositories/NotificationRepository.js';

describe('CreateNotification', () => {
  let repository: NotificationRepository;
  let useCase: CreateNotification;

  const input = {
    eventId: 'event-123',
    userId: 'user-123',
    title: 'Application received',
    message: 'Your application was submitted successfully.',
    type: 'APPLICATION_SUBMITTED' as const,
    isRead: false,
  };

  const createdNotification: Notification = {
    id: 'notification-123',
    ...input,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = {
      create: vi.fn().mockResolvedValue(createdNotification),
      findByUser: vi.fn(),
      countUnread: vi.fn(),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn(),
      delete: vi.fn(),
    };

    useCase = new CreateNotification(repository);
  });

  it('should create a notification successfully', async () => {
    const result = await useCase.execute(input);

    expect(result).toEqual(createdNotification);
    expect(repository.create).toHaveBeenCalledWith(input);
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  it('should reject when eventId is missing', async () => {
    await expect(useCase.execute({ ...input, eventId: '' })).rejects.toThrow(
      'Event ID and user ID are required'
    );

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject when userId is missing', async () => {
    await expect(useCase.execute({ ...input, userId: '' })).rejects.toThrow(
      'Event ID and user ID are required'
    );

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject when title is empty', async () => {
    await expect(useCase.execute({ ...input, title: '' })).rejects.toThrow(
      'Notification title and message are required'
    );

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject when title contains only whitespace', async () => {
    await expect(useCase.execute({ ...input, title: '   ' })).rejects.toThrow(
      'Notification title and message are required'
    );

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject when message is empty', async () => {
    await expect(useCase.execute({ ...input, message: '' })).rejects.toThrow(
      'Notification title and message are required'
    );

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject when message contains only whitespace', async () => {
    await expect(useCase.execute({ ...input, message: '   ' })).rejects.toThrow(
      'Notification title and message are required'
    );

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject whitespace-only event IDs', async () => {
    await expect(useCase.execute({ ...input, eventId: '   ' })).rejects.toThrow(
      'Event ID and user ID are required'
    );

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should reject whitespace-only user IDs', async () => {
    await expect(useCase.execute({ ...input, userId: '   ' })).rejects.toThrow(
      'Event ID and user ID are required'
    );

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('should trim notification fields before saving', async () => {
    await useCase.execute({
      ...input,
      eventId: ' event-123 ',
      userId: ' user-123 ',
      title: ' Application received ',
      message: ' Your application was submitted successfully. ',
    });

    expect(repository.create).toHaveBeenCalledWith({
      ...input,
      eventId: 'event-123',
      userId: 'user-123',
      title: 'Application received',
      message: 'Your application was submitted successfully.',
    });
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.create).mockRejectedValue(new Error('Database connection failed'));

    await expect(useCase.execute(input)).rejects.toThrow('Database connection failed');
  });
});
