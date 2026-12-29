import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SendMessage } from '../src/application/use-cases/SendMessage.js';
import { MessageError } from '../src/application/errors/MessageError.js';
import { Message } from '../src/domain/entities/Message.js';
import { Conversation } from '../src/domain/entities/Conversation.js';

import type { MessageRepository } from '../src/domain/repositories/MessageRepository.js';
import type { ConversationRepository } from '../src/domain/repositories/ConversationRepository.js';
import type { NotificationPublisher } from '../src/application/interfaces/NotificationPublisher.js';

describe('SendMessage', () => {
  let useCase: SendMessage;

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

  const notificationPublisher = {
    publish: vi.fn(),
  };

  const createConversation = (
    overrides: Partial<{
      id: string;
      applicationId: string;
      jobId: string;
      workerId: string;
      recruiterId: string;
    }> = {}
  ) =>
    Conversation.create({
      id: overrides.id ?? 'conversation-1',
      applicationId: overrides.applicationId ?? 'application-1',
      jobId: overrides.jobId ?? 'job-1',
      workerId: overrides.workerId ?? 'worker-1',
      recruiterId: overrides.recruiterId ?? 'recruiter-1',
    });

  beforeEach(() => {
    vi.clearAllMocks();

    useCase = new SendMessage(
      messageRepository as unknown as MessageRepository,
      conversationRepository as unknown as ConversationRepository,
      notificationPublisher as unknown as NotificationPublisher
    );

    conversationRepository.findById.mockResolvedValue(createConversation());
    conversationRepository.update.mockImplementation(
      async (conversation: Conversation) => conversation
    );

    messageRepository.create.mockImplementation(async (message: Message) => message);

    notificationPublisher.publish.mockResolvedValue(undefined);
  });

  it('should send a message from a worker to a recruiter', async () => {
    const result = await useCase.execute({
      conversationId: 'conversation-1',
      senderId: 'worker-1',
      content: 'Hello recruiter',
    });

    expect(result).toBeInstanceOf(Message);
    expect(result.senderId).toBe('worker-1');
    expect(result.receiverId).toBe('recruiter-1');
    expect(result.content).toBe('Hello recruiter');
    expect(result.status).toBe('SENT');

    expect(messageRepository.create).toHaveBeenCalledOnce();
    expect(conversationRepository.update).toHaveBeenCalledOnce();

    expect(notificationPublisher.publish).toHaveBeenCalledWith(expect.any(String), [
      expect.objectContaining({
        userId: 'recruiter-1',
        senderId: 'worker-1',
        type: 'MESSAGE_RECEIVED',
        referenceId: 'conversation-1',
      }),
    ]);
  });

  it('should send a message from a recruiter to a worker', async () => {
    const result = await useCase.execute({
      conversationId: 'conversation-1',
      senderId: 'recruiter-1',
      content: 'Your application is under review',
    });

    expect(result.senderId).toBe('recruiter-1');
    expect(result.receiverId).toBe('worker-1');

    expect(notificationPublisher.publish).toHaveBeenCalledWith(expect.any(String), [
      expect.objectContaining({
        userId: 'worker-1',
        senderId: 'recruiter-1',
      }),
    ]);
  });

  it('should trim leading and trailing spaces from message content', async () => {
    const result = await useCase.execute({
      conversationId: 'conversation-1',
      senderId: 'worker-1',
      content: '   Hello there   ',
    });

    expect(result.content).toBe('Hello there');
  });

  it('should accept a message containing exactly 5000 characters', async () => {
    const content = 'a'.repeat(5000);

    const result = await useCase.execute({
      conversationId: 'conversation-1',
      senderId: 'worker-1',
      content,
    });

    expect(result.content).toHaveLength(5000);
  });

  it('should reject a message exceeding 5000 characters', async () => {
    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'worker-1',
        content: 'a'.repeat(5001),
      })
    ).rejects.toMatchObject({
      message: 'Message cannot exceed 5000 characters',
      statusCode: 400,
    });

    expect(messageRepository.create).not.toHaveBeenCalled();
  });

  it('should reject an empty conversation ID', async () => {
    await expect(
      useCase.execute({
        conversationId: ' ',
        senderId: 'worker-1',
        content: 'Hello',
      })
    ).rejects.toBeInstanceOf(MessageError);
  });

  it('should reject an empty sender ID', async () => {
    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: ' ',
        content: 'Hello',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('should reject empty message content', async () => {
    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'worker-1',
        content: '   ',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('should reject when the conversation does not exist', async () => {
    conversationRepository.findById.mockResolvedValue(null);

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'worker-1',
        content: 'Hello',
      })
    ).rejects.toMatchObject({
      message: 'Conversation not found',
      statusCode: 404,
    });
  });

  it('should reject when the conversation is closed', async () => {
    const conversation = createConversation();
    conversation.close();

    conversationRepository.findById.mockResolvedValue(conversation);

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'worker-1',
        content: 'Hello',
      })
    ).rejects.toMatchObject({
      message: 'This conversation is closed',
      statusCode: 403,
    });
  });

  it('should reject a sender who is not a conversation participant', async () => {
    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'unknown-user',
        content: 'Hello',
      })
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(messageRepository.create).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should propagate message repository errors', async () => {
    messageRepository.create.mockRejectedValue(new Error('Database create failed'));

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'worker-1',
        content: 'Hello',
      })
    ).rejects.toThrow('Database create failed');

    expect(conversationRepository.update).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should propagate conversation update errors', async () => {
    conversationRepository.update.mockRejectedValue(new Error('Conversation update failed'));

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'worker-1',
        content: 'Hello',
      })
    ).rejects.toThrow('Conversation update failed');

    expect(messageRepository.create).toHaveBeenCalledOnce();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should propagate notification publishing errors', async () => {
    notificationPublisher.publish.mockRejectedValue(new Error('Notification publishing failed'));

    await expect(
      useCase.execute({
        conversationId: 'conversation-1',
        senderId: 'worker-1',
        content: 'Hello',
      })
    ).rejects.toThrow('Notification publishing failed');

    expect(messageRepository.create).toHaveBeenCalledOnce();
    expect(conversationRepository.update).toHaveBeenCalledOnce();
  });

  it('should truncate notification messages exceeding 100 characters', async () => {
    const content = 'a'.repeat(150);

    await useCase.execute({
      conversationId: 'conversation-1',
      senderId: 'worker-1',
      content,
    });

    expect(notificationPublisher.publish).toHaveBeenCalledWith(expect.any(String), [
      expect.objectContaining({
        message: `${'a'.repeat(100)}...`,
      }),
    ]);
  });
});
