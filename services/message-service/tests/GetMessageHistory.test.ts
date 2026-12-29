import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GetMessageHistory } from '../src/application/use-cases/GetMessageHistory.js';
import { Conversation } from '../src/domain/entities/Conversation.js';
import { Message } from '../src/domain/entities/Message.js';

import type { MessageRepository } from '../src/domain/repositories/MessageRepository.js';
import type { ConversationRepository } from '../src/domain/repositories/ConversationRepository.js';

describe('GetMessageHistory', () => {
  let useCase: GetMessageHistory;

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

  const createMessage = (id: string) =>
    Message.create({
      id,
      conversationId: 'conversation-1',
      applicationId: 'application-1',
      senderId: 'worker-1',
      receiverId: 'recruiter-1',
      content: `Message ${id}`,
    });

  beforeEach(() => {
    vi.clearAllMocks();

    useCase = new GetMessageHistory(
      messageRepository as unknown as MessageRepository,
      conversationRepository as unknown as ConversationRepository
    );

    conversationRepository.findById.mockResolvedValue(createConversation());
    messageRepository.findByConversationId.mockResolvedValue([]);
  });

  it('should return message history for a worker', async () => {
    const messages = [createMessage('1'), createMessage('2')];
    messageRepository.findByConversationId.mockResolvedValue(messages);

    const result = await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
    });

    expect(result.messages).toEqual(messages);
    expect(result.hasMore).toBe(false);
    expect(messageRepository.findByConversationId).toHaveBeenCalledWith(
      'conversation-1',
      31,
      undefined
    );
  });

  it('should return message history for a recruiter', async () => {
    const messages = [createMessage('1')];
    messageRepository.findByConversationId.mockResolvedValue(messages);

    const result = await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'recruiter-1',
    });

    expect(result.messages).toEqual(messages);
    expect(result.hasMore).toBe(false);
  });

  it('should return an empty array when no messages exist', async () => {
    const result = await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
    });

    expect(result).toEqual({
      messages: [],
      hasMore: false,
    });
  });

  it('should use the default limit of 30', async () => {
    await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
    });

    expect(messageRepository.findByConversationId).toHaveBeenCalledWith(
      'conversation-1',
      31,
      undefined
    );
  });

  it('should use a custom limit', async () => {
    await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
      limit: 10,
    });

    expect(messageRepository.findByConversationId).toHaveBeenCalledWith(
      'conversation-1',
      11,
      undefined
    );
  });

  it('should clamp a limit below 1 to 1', async () => {
    await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
      limit: 0,
    });

    expect(messageRepository.findByConversationId).toHaveBeenCalledWith(
      'conversation-1',
      2,
      undefined
    );
  });

  it('should clamp a limit above 100 to 100', async () => {
    await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
      limit: 150,
    });

    expect(messageRepository.findByConversationId).toHaveBeenCalledWith(
      'conversation-1',
      101,
      undefined
    );
  });

  it('should remove the extra message and set hasMore to true', async () => {
    const messages = [
      createMessage('1'),
      createMessage('2'),
      createMessage('3'),
      createMessage('4'),
    ];

    messageRepository.findByConversationId.mockResolvedValue(messages);

    const result = await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
      limit: 3,
    });

    expect(result.messages).toHaveLength(3);
    expect(result.messages.map((message) => message.id)).toEqual(['2', '3', '4']);
    expect(result.hasMore).toBe(true);
  });

  it('should set hasMore to false when the result does not exceed the limit', async () => {
    const messages = [createMessage('1'), createMessage('2'), createMessage('3')];

    messageRepository.findByConversationId.mockResolvedValue(messages);

    const result = await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
      limit: 3,
    });

    expect(result.messages).toHaveLength(3);
    expect(result.hasMore).toBe(false);
  });

  it('should pass the before date to the repository', async () => {
    const before = new Date('2026-12-20T10:00:00.000Z');

    await useCase.execute({
      conversationId: 'conversation-1',
      userId: 'worker-1',
      limit: 10,
      before,
    });

    expect(messageRepository.findByConversationId).toHaveBeenCalledWith(
      'conversation-1',
      11,
      before
    );
  });

  it('should reject an empty conversation ID', async () => {
    await expect(
      useCase.execute({
        conversationId: ' ',
        userId: 'worker-1',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
    });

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

    expect(messageRepository.findByConversationId).not.toHaveBeenCalled();
  });

  it('should reject a user who is not a conversation participant', async () => {
    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        userId: 'unknown-user',
      })
    ).rejects.toMatchObject({
      message: 'You are not authorized to view these messages',
      statusCode: 403,
    });

    expect(messageRepository.findByConversationId).not.toHaveBeenCalled();
  });
});
