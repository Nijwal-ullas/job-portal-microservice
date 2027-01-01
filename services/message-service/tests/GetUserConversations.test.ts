import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GetUserConversations } from '../src/application/use-cases/GetUserConversations.js';
import { Conversation } from '../src/domain/entities/Conversation.js';

import type { ConversationRepository } from '../src/domain/repositories/ConversationRepository.js';
import type { HttpAuthServiceClient } from '../src/infrastructure/clients/HttpAuthServiceClient.js';
import type { HttpProfileServiceClient } from '../src/infrastructure/clients/HttpProfileServiceClient.js';
import type { HttpJobServiceClient } from '../src/infrastructure/clients/HttpJobServiceClient.js';
import type { MessageRepository } from '../src/domain/repositories/MessageRepository.js';

describe('GetUserConversations', () => {
  let useCase: GetUserConversations;

  const createConversation1 = () =>
    Conversation.create({
      id: 'conversation-1',
      applicationId: 'application-1',
      jobId: 'job-1',
      workerId: 'worker-1',
      recruiterId: 'recruiter-1',
    });

  const createConversation2 = () =>
    Conversation.create({
      id: 'conversation-2',
      applicationId: 'application-2',
      jobId: 'job-2',
      workerId: 'worker-1',
      recruiterId: 'recruiter-2',
    });

  const conversationRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    findByApplicationId: vi.fn(),
    findByParticipants: vi.fn(),
    findByParticipantId: vi.fn(),
    update: vi.fn(),
  };

  const authServiceClient = {
    getUserById: vi.fn(),
  };

  const profileServiceClient = {
    getRecruiterByUserId: vi.fn(),
  };

  const jobServiceClient = {
    getJobById: vi.fn(),
  };

  const messageRepository = {
    countUnreadByConversation: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();

    messageRepository.countUnreadByConversation.mockResolvedValue(0);

    jobServiceClient.getJobById.mockResolvedValue({
      jobId: 'job-1',
      jobTitle: 'Full Stack Developer',
    });

    useCase = new GetUserConversations(
      conversationRepository as unknown as ConversationRepository,
      authServiceClient as unknown as HttpAuthServiceClient,
      profileServiceClient as unknown as HttpProfileServiceClient,
      jobServiceClient as unknown as HttpJobServiceClient,
      messageRepository as unknown as MessageRepository
    );
  });

  it('should return worker conversations with recruiter and job details', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([createConversation1()]);

    profileServiceClient.getRecruiterByUserId.mockResolvedValue({
      userId: 'recruiter-1',
      recruiterName: 'John Recruiter',
      companyName: 'ABC Technologies',
    });

    const result = await useCase.execute({
      userId: 'worker-1',
      role: 'WORKER',
    });

    expect(result).toHaveLength(1);
    expect(result[0].participantName).toBe('John Recruiter');
    expect(result[0].participantCompany).toBe('ABC Technologies');
    expect(result[0].jobTitle).toBe('Full Stack Developer');
    expect(result[0].applicationId).toBe('application-1');

    expect(result[0].unreadCount).toBe(0);

    expect(messageRepository.countUnreadByConversation).toHaveBeenCalledWith(
      'conversation-1',
      'worker-1'
    );

    expect(profileServiceClient.getRecruiterByUserId).toHaveBeenCalledWith('recruiter-1');
    expect(jobServiceClient.getJobById).toHaveBeenCalledWith('job-1');
    expect(authServiceClient.getUserById).not.toHaveBeenCalled();
  });

  it('should return recruiter conversations with worker and job details', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([createConversation1()]);

    authServiceClient.getUserById.mockResolvedValue({
      userId: 'worker-1',
      name: 'Alex Worker',
      email: 'alex@example.com',
      role: 'WORKER',
    });

    const result = await useCase.execute({
      userId: 'recruiter-1',
      role: 'RECRUITER',
    });

    expect(result).toHaveLength(1);
    expect(result[0].participantName).toBe('Alex Worker');
    expect(result[0].participantCompany).toBeUndefined();
    expect(result[0].jobTitle).toBe('Full Stack Developer');
    expect(result[0].applicationId).toBe('application-1');

    expect(result[0].unreadCount).toBe(0);

    expect(messageRepository.countUnreadByConversation).toHaveBeenCalledWith(
      'conversation-1',
      'recruiter-1'
    );

    expect(authServiceClient.getUserById).toHaveBeenCalledWith('worker-1');
    expect(jobServiceClient.getJobById).toHaveBeenCalledWith('job-1');
    expect(profileServiceClient.getRecruiterByUserId).not.toHaveBeenCalled();
  });

  it('should return all conversations for a user with their respective job titles', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([
      createConversation1(),
      createConversation2(),
    ]);

    profileServiceClient.getRecruiterByUserId
      .mockResolvedValueOnce({
        userId: 'recruiter-1',
        recruiterName: 'John',
        companyName: 'Company One',
      })
      .mockResolvedValueOnce({
        userId: 'recruiter-2',
        recruiterName: 'Mary',
        companyName: 'Company Two',
      });

    jobServiceClient.getJobById
      .mockResolvedValueOnce({
        jobId: 'job-1',
        jobTitle: 'Frontend Developer',
      })
      .mockResolvedValueOnce({
        jobId: 'job-2',
        jobTitle: 'Backend Developer',
      });

    const result = await useCase.execute({
      userId: 'worker-1',
      role: 'WORKER',
    });

    expect(result).toHaveLength(2);
    expect(result[0].participantName).toBe('John');
    expect(result[0].jobTitle).toBe('Frontend Developer');
    expect(result[1].participantName).toBe('Mary');
    expect(result[1].jobTitle).toBe('Backend Developer');

    expect(profileServiceClient.getRecruiterByUserId).toHaveBeenCalledTimes(2);
    expect(jobServiceClient.getJobById).toHaveBeenCalledTimes(2);
  });

  it('should return an empty array when the user has no conversations', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([]);

    const result = await useCase.execute({
      userId: 'worker-1',
      role: 'WORKER',
    });

    expect(result).toEqual([]);
    expect(profileServiceClient.getRecruiterByUserId).not.toHaveBeenCalled();
    expect(authServiceClient.getUserById).not.toHaveBeenCalled();
    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
  });

  it('should reject an empty user ID', async () => {
    await expect(
      useCase.execute({
        userId: ' ',
        role: 'WORKER',
      })
    ).rejects.toMatchObject({
      message: 'User ID is required',
      statusCode: 400,
    });

    expect(conversationRepository.findByParticipantId).not.toHaveBeenCalled();
  });

  it('should use Recruiter as fallback when recruiter details are unavailable', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([createConversation1()]);

    profileServiceClient.getRecruiterByUserId.mockResolvedValue(null);

    const result = await useCase.execute({
      userId: 'worker-1',
      role: 'WORKER',
    });

    expect(result[0].participantName).toBe('Recruiter');
    expect(result[0].participantCompany).toBeUndefined();
    expect(result[0].jobTitle).toBe('Full Stack Developer');
  });

  it('should use Worker as fallback when worker details are unavailable', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([createConversation1()]);

    authServiceClient.getUserById.mockResolvedValue(null);

    const result = await useCase.execute({
      userId: 'recruiter-1',
      role: 'RECRUITER',
    });

    expect(result[0].participantName).toBe('Worker');
    expect(result[0].jobTitle).toBe('Full Stack Developer');
  });

  it('should use Job unavailable when job details are not found', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([createConversation1()]);

    profileServiceClient.getRecruiterByUserId.mockResolvedValue({
      userId: 'recruiter-1',
      recruiterName: 'John',
      companyName: 'ABC Technologies',
    });

    jobServiceClient.getJobById.mockResolvedValue(null);

    const result = await useCase.execute({
      userId: 'worker-1',
      role: 'WORKER',
    });

    expect(result[0].jobTitle).toBe('Job unavailable');
  });

  it('should propagate conversation repository errors', async () => {
    conversationRepository.findByParticipantId.mockRejectedValue(new Error('Database unavailable'));

    await expect(
      useCase.execute({
        userId: 'worker-1',
        role: 'WORKER',
      })
    ).rejects.toThrow('Database unavailable');
  });

  it('should propagate recruiter profile service errors', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([createConversation1()]);

    profileServiceClient.getRecruiterByUserId.mockRejectedValue(
      new Error('Profile Service unavailable')
    );

    await expect(
      useCase.execute({
        userId: 'worker-1',
        role: 'WORKER',
      })
    ).rejects.toThrow('Profile Service unavailable');
  });

  it('should propagate Auth Service errors', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([createConversation1()]);

    authServiceClient.getUserById.mockRejectedValue(new Error('Auth Service unavailable'));

    await expect(
      useCase.execute({
        userId: 'recruiter-1',
        role: 'RECRUITER',
      })
    ).rejects.toThrow('Auth Service unavailable');
  });

  it('should propagate Job Service errors', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([createConversation1()]);

    jobServiceClient.getJobById.mockRejectedValue(new Error('Job Service unavailable'));

    await expect(
      useCase.execute({
        userId: 'worker-1',
        role: 'WORKER',
      })
    ).rejects.toThrow('Job Service unavailable');
  });

  it('should return the correct unread count for each conversation', async () => {
    conversationRepository.findByParticipantId.mockResolvedValue([
      createConversation1(),
      createConversation2(),
    ]);

    messageRepository.countUnreadByConversation.mockResolvedValueOnce(3).mockResolvedValueOnce(5);

    profileServiceClient.getRecruiterByUserId
      .mockResolvedValueOnce({
        userId: 'recruiter-1',
        recruiterName: 'John',
        companyName: 'Company One',
      })
      .mockResolvedValueOnce({
        userId: 'recruiter-2',
        recruiterName: 'Mary',
        companyName: 'Company Two',
      });

    jobServiceClient.getJobById
      .mockResolvedValueOnce({
        jobId: 'job-1',
        jobTitle: 'Frontend Developer',
      })
      .mockResolvedValueOnce({
        jobId: 'job-2',
        jobTitle: 'Backend Developer',
      });

    const result = await useCase.execute({
      userId: 'worker-1',
      role: 'WORKER',
    });

    expect(result).toHaveLength(2);
    expect(result[0].unreadCount).toBe(3);
    expect(result[1].unreadCount).toBe(5);

    expect(messageRepository.countUnreadByConversation).toHaveBeenCalledTimes(2);
  });
});
