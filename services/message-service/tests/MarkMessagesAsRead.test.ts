import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MarkMessagesAsRead } from '../src/application/use-cases/MarkMessagesAsRead.js';
import { MessageError } from '../src/application/errors/MessageError.js';
import { Conversation } from '../src/domain/entities/Conversation.js';

import type { MessageRepository } from '../src/domain/repositories/MessageRepository.js';
import type { ConversationRepository } from '../src/domain/repositories/ConversationRepository.js';

describe('MarkMessagesAsRead', () => {
  let useCase: MarkMessagesAsRead;

  const messageRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    findByConversationId: vi.fn(),
    markAsRead: vi.fn(),
    updateStatus: vi.fn(),
  };

  const conversationRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    findByApplicationId: vi.fn(),
    findByParticipants: vi.fn(),
    findByParticipantId: vi.fn(),
    update: vi.fn(),
  };

  const createConversation = () =>
    Conversation.create({
      id: 'conversation-1',
      applicationId: 'application-1',
      jobId: 'job-1',
      workerId: 'worker-1',
      recruiterId: 'recruiter-1',
    });

  beforeEach(() => {
    vi.clearAllMocks();

    useCase = new MarkMessagesAsRead(
      messageRepository as unknown as MessageRepository,
      conversationRepository as unknown as ConversationRepository
    );

    conversationRepository.findById.mockResolvedValue(createConversation());
    messageRepository.markAsRead.mockResolvedValue(3);
  });

  it('should mark messages as read for a worker', async () => {
    const result = await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
    });

    expect(result).toEqual({ modifiedCount: 3 });

    expect(messageRepository.markAsRead).toHaveBeenCalledWith('conversation-1', 'worker-1');
  });

  it('should mark messages as read for a recruiter', async () => {
    const result = await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'recruiter-1',
    });

    expect(result).toEqual({ modifiedCount: 3 });

    expect(messageRepository.markAsRead).toHaveBeenCalledWith('conversation-1', 'recruiter-1');
  });

  it('should return zero when there are no unread messages', async () => {
    messageRepository.markAsRead.mockResolvedValue(0);

    const result = await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
    });

    expect(result).toEqual({ modifiedCount: 0 });
  });

  it('should reject an empty conversation ID', async () => {
    await expect(
      useCase.execute({
        conversationId: ' ',
        userId: 'worker-1',
      })
    ).rejects.toMatchObject({
      message: 'Conversation ID and user ID are required',
      statusCode: 400,
    });

    expect(conversationRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject an empty user ID', async () => {
    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        userId: ' ',
      })
    ).rejects.toBeInstanceOf(MessageError);

    expect(conversationRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject when the conversation does not exist', async () => {
    conversationRepository.findById.mockResolvedValue(null);

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        userId: 'worker-1',
      })
    ).rejects.toMatchObject({
      message: 'Conversation not found',
      statusCode: 404,
    });

    expect(messageRepository.markAsRead).not.toHaveBeenCalled();
  });

  it('should reject a user who is not a conversation participant', async () => {
    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        userId: 'unknown-user',
      })
    ).rejects.toMatchObject({
      message: 'You are not authorized to access this conversation',
      statusCode: 403,
    });

    expect(messageRepository.markAsRead).not.toHaveBeenCalled();
  });

  it('should propagate message repository errors', async () => {
    messageRepository.markAsRead.mockRejectedValue(new Error('Failed to mark messages as read'));

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        userId: 'worker-1',
      })
    ).rejects.toThrow('Failed to mark messages as read');
  });
});
