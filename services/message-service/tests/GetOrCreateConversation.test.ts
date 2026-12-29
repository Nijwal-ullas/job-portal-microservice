import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GetOrCreateConversation } from '../src/application/use-cases/GetOrCreateConversation.js';
import { MessageError } from '../src/application/errors/MessageError.js';
import { Conversation } from '../src/domain/entities/Conversation.js';

import type { ConversationRepository } from '../src/domain/repositories/ConversationRepository.js';
import type { HttpApplicationServiceClient } from '../src/infrastructure/clients/HttpApplicationServiceClient.js';

describe('GetOrCreateConversation', () => {
  let useCase: GetOrCreateConversation;

  const application = {
    applicationId: 'application-123',
    jobId: 'job-123',
    workerId: 'worker-123',
    recruiterId: 'recruiter-123',
    applicationStatus: 'SHORTLISTED',
  };

  const conversationRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    findByApplicationId: vi.fn(),
    findByParticipants: vi.fn(),
    findByParticipantId: vi.fn(),
    update: vi.fn(),
  };

  const applicationServiceClient = {
    verifyApplicationAccess: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    useCase = new GetOrCreateConversation(
      conversationRepository as unknown as ConversationRepository,
      applicationServiceClient as unknown as HttpApplicationServiceClient
    );
  });

  it('should return the existing conversation for the same application', async () => {
    const existingConversation = Conversation.create({
      id: 'conversation-123',
      applicationId: application.applicationId,
      jobId: application.jobId,
      workerId: application.workerId,
      recruiterId: application.recruiterId,
    });

    applicationServiceClient.verifyApplicationAccess.mockResolvedValue(application);
    conversationRepository.findByApplicationId.mockResolvedValue(existingConversation);

    const result = await useCase.execute({
      applicationId: application.applicationId,
      userId: application.workerId,
    });

    expect(result).toBe(existingConversation);
    expect(conversationRepository.findByApplicationId).toHaveBeenCalledWith(
      application.applicationId
    );
    expect(conversationRepository.create).not.toHaveBeenCalled();
  });

  it('should create a new conversation when one does not exist for the application', async () => {
    const newConversation = Conversation.create({
      applicationId: application.applicationId,
      jobId: application.jobId,
      workerId: application.workerId,
      recruiterId: application.recruiterId,
    });

    applicationServiceClient.verifyApplicationAccess.mockResolvedValue(application);
    conversationRepository.findByApplicationId.mockResolvedValue(null);
    conversationRepository.create.mockResolvedValue(newConversation);

    const result = await useCase.execute({
      applicationId: application.applicationId,
      userId: application.workerId,
    });

    expect(result).toBe(newConversation);
    expect(conversationRepository.create).toHaveBeenCalledOnce();

    const createdConversation = conversationRepository.create.mock.calls[0][0];

    expect(createdConversation.applicationId).toBe(application.applicationId);
    expect(createdConversation.jobId).toBe(application.jobId);
    expect(createdConversation.workerId).toBe(application.workerId);
    expect(createdConversation.recruiterId).toBe(application.recruiterId);
  });

  it('should create separate conversations for different applications', async () => {
    const secondApplication = {
      ...application,
      applicationId: 'application-456',
      jobId: 'job-456',
    };

    const firstConversation = Conversation.create({
      applicationId: application.applicationId,
      jobId: application.jobId,
      workerId: application.workerId,
      recruiterId: application.recruiterId,
    });

    const secondConversation = Conversation.create({
      applicationId: secondApplication.applicationId,
      jobId: secondApplication.jobId,
      workerId: secondApplication.workerId,
      recruiterId: secondApplication.recruiterId,
    });

    applicationServiceClient.verifyApplicationAccess
      .mockResolvedValueOnce(application)
      .mockResolvedValueOnce(secondApplication);

    conversationRepository.findByApplicationId
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);

    conversationRepository.create
      .mockResolvedValueOnce(firstConversation)
      .mockResolvedValueOnce(secondConversation);

    const firstResult = await useCase.execute({
      applicationId: application.applicationId,
      userId: application.workerId,
    });

    const secondResult = await useCase.execute({
      applicationId: secondApplication.applicationId,
      userId: application.workerId,
    });

    expect(firstResult).toBe(firstConversation);
    expect(secondResult).toBe(secondConversation);

    expect(conversationRepository.findByApplicationId).toHaveBeenNthCalledWith(
      1,
      application.applicationId
    );

    expect(conversationRepository.findByApplicationId).toHaveBeenNthCalledWith(
      2,
      secondApplication.applicationId
    );

    expect(conversationRepository.create).toHaveBeenCalledTimes(2);
  });

  it('should reject an empty application ID', async () => {
    await expect(
      useCase.execute({
        applicationId: ' ',
        userId: application.workerId,
      })
    ).rejects.toMatchObject({
      message: 'Application ID and user ID are required',
      statusCode: 400,
    });

    expect(applicationServiceClient.verifyApplicationAccess).not.toHaveBeenCalled();
  });

  it('should reject an empty user ID', async () => {
    await expect(
      useCase.execute({
        applicationId: application.applicationId,
        userId: ' ',
      })
    ).rejects.toMatchObject({
      message: 'Application ID and user ID are required',
      statusCode: 400,
    });

    expect(applicationServiceClient.verifyApplicationAccess).not.toHaveBeenCalled();
  });

  it('should reject access when the application service returns null', async () => {
    applicationServiceClient.verifyApplicationAccess.mockResolvedValue(null);

    await expect(
      useCase.execute({
        applicationId: application.applicationId,
        userId: 'unauthorized-user',
      })
    ).rejects.toThrow('You are not authorized to access this application conversation');

    try {
      await useCase.execute({
        applicationId: application.applicationId,
        userId: 'unauthorized-user',
      });
    } catch (error) {
      expect(error).toBeInstanceOf(MessageError);
      expect((error as MessageError).statusCode).toBe(403);
    }

    expect(conversationRepository.findByApplicationId).not.toHaveBeenCalled();
  });

  it('should return a 503 error when application access verification fails', async () => {
    applicationServiceClient.verifyApplicationAccess.mockRejectedValue(
      new Error('Application service unavailable')
    );

    await expect(
      useCase.execute({
        applicationId: application.applicationId,
        userId: application.workerId,
      })
    ).rejects.toMatchObject({
      message: 'Unable to verify application access. Please try again.',
      statusCode: 503,
    });

    expect(conversationRepository.findByApplicationId).not.toHaveBeenCalled();
  });

  it('should propagate conversation lookup errors', async () => {
    applicationServiceClient.verifyApplicationAccess.mockResolvedValue(application);

    conversationRepository.findByApplicationId.mockRejectedValue(
      new Error('Database lookup failed')
    );

    await expect(
      useCase.execute({
        applicationId: application.applicationId,
        userId: application.workerId,
      })
    ).rejects.toThrow('Database lookup failed');
  });

  it('should propagate conversation creation errors', async () => {
    applicationServiceClient.verifyApplicationAccess.mockResolvedValue(application);
    conversationRepository.findByApplicationId.mockResolvedValue(null);

    conversationRepository.create.mockRejectedValue(new Error('Database creation failed'));

    await expect(
      useCase.execute({
        applicationId: application.applicationId,
        userId: application.workerId,
      })
    ).rejects.toThrow('Database creation failed');
  });
});
