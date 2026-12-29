import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GetWorkerInterviewStatuses } from '../../src/application/use-cases/GetWorkerInterviewStatuses.js';
import type { InterviewSessionRepository } from '../../src/domain/repositories/InterviewSessionRepository.js';

describe('GetWorkerInterviewStatuses', () => {
  let useCase: GetWorkerInterviewStatuses;

  let sessionRepository: {
    findByWorkerId: ReturnType<typeof vi.fn>;
  };

  const sessions = [
    {
      id: 'session-1',
      applicationId: 'application-1',
      workerId: 'worker-123',
      status: 'IN_PROGRESS',
      submittedAt: undefined,
      evaluatedAt: undefined,
      totalScore: undefined,
    },
    {
      id: 'session-2',
      applicationId: 'application-2',
      workerId: 'worker-123',
      status: 'SUBMITTED',
      submittedAt: new Date('2026-12-20T10:00:00.000Z'),
      evaluatedAt: undefined,
      totalScore: undefined,
    },
    {
      id: 'session-3',
      applicationId: 'application-3',
      workerId: 'worker-123',
      status: 'EVALUATED',
      submittedAt: new Date('2026-12-21T10:00:00.000Z'),
      evaluatedAt: new Date('2026-12-21T10:30:00.000Z'),
      totalScore: 85,
    },
  ];

  beforeEach(() => {
    sessionRepository = {
      findByWorkerId: vi.fn().mockResolvedValue(sessions),
    };

    useCase = new GetWorkerInterviewStatuses(
      sessionRepository as unknown as InterviewSessionRepository
    );
  });

  it('should return interview statuses for a worker', async () => {
    const result = await useCase.execute('worker-123');

    expect(result).toHaveLength(3);
    expect(result[0].sessionId).toBe('session-1');
    expect(result[1].sessionId).toBe('session-2');
    expect(result[2].sessionId).toBe('session-3');
  });

  it('should reject an empty worker ID', async () => {
    await expect(useCase.execute('')).rejects.toThrow('Worker ID is required');

    expect(sessionRepository.findByWorkerId).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only worker ID', async () => {
    await expect(useCase.execute('   ')).rejects.toThrow('Worker ID is required');

    expect(sessionRepository.findByWorkerId).not.toHaveBeenCalled();
  });

  it('should call the repository with the worker ID', async () => {
    await useCase.execute('worker-123');

    expect(sessionRepository.findByWorkerId).toHaveBeenCalledOnce();
    expect(sessionRepository.findByWorkerId).toHaveBeenCalledWith('worker-123');
  });

  it('should return only the intended status fields', async () => {
    const result = await useCase.execute('worker-123');

    expect(result[0]).toEqual({
      sessionId: 'session-1',
      applicationId: 'application-1',
      status: 'IN_PROGRESS',
      submittedAt: undefined,
      evaluatedAt: undefined,
      totalScore: undefined,
    });

    expect(result[0]).not.toHaveProperty('workerId');
    expect(result[0]).not.toHaveProperty('questions');
    expect(result[0]).not.toHaveProperty('answers');
    expect(result[0]).not.toHaveProperty('evaluation');
  });

  it('should return submitted interview information', async () => {
    const result = await useCase.execute('worker-123');

    expect(result[1]).toEqual({
      sessionId: 'session-2',
      applicationId: 'application-2',
      status: 'SUBMITTED',
      submittedAt: sessions[1].submittedAt,
      evaluatedAt: undefined,
      totalScore: undefined,
    });
  });

  it('should return the total score for an evaluated interview', async () => {
    const result = await useCase.execute('worker-123');

    expect(result[2]).toEqual({
      sessionId: 'session-3',
      applicationId: 'application-3',
      status: 'EVALUATED',
      submittedAt: sessions[2].submittedAt,
      evaluatedAt: sessions[2].evaluatedAt,
      totalScore: 85,
    });
  });

  it('should return an empty array when the worker has no interviews', async () => {
    sessionRepository.findByWorkerId.mockResolvedValue([]);

    const result = await useCase.execute('worker-123');

    expect(result).toEqual([]);
  });

  it('should preserve the repository result order', async () => {
    const result = await useCase.execute('worker-123');

    expect(result.map((item) => item.sessionId)).toEqual(['session-1', 'session-2', 'session-3']);
  });

  it('should propagate repository errors', async () => {
    const error = new Error('Database lookup failed');

    sessionRepository.findByWorkerId.mockRejectedValue(error);

    await expect(useCase.execute('worker-123')).rejects.toBe(error);
  });
});
