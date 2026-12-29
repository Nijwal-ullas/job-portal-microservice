import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GetRecruiterInterviewReport } from '../../src/application/use-cases/GetRecruiterInterviewReport.js';
import type { InterviewSessionRepository } from '../../src/domain/repositories/InterviewSessionRepository.js';

describe('GetRecruiterInterviewReport', () => {
  let useCase: GetRecruiterInterviewReport;

  let sessionRepository: {
    findByApplicationId: ReturnType<typeof vi.fn>;
  };

  const evaluation = {
    totalScore: 85,
    summary: 'Strong overall performance.',
    overallStrengths: ['Good technical knowledge'],
    areasForImprovement: ['Improve communication'],
    questionEvaluations: [
      {
        questionNumber: 1,
        score: 85,
        maxScore: 100,
        technicalAccuracy: 90,
        relevance: 80,
        completeness: 85,
        feedback: 'Good answer.',
        strengths: ['Clear explanation'],
        improvements: ['Add more examples'],
      },
    ],
  };

  const session = {
    id: 'session-123',
    applicationId: 'application-123',
    recruiterId: 'recruiter-123',
    status: 'EVALUATED',
    totalScore: 85,
    submittedAt: new Date('2026-12-20T10:00:00.000Z'),
    evaluatedAt: new Date('2026-12-20T10:30:00.000Z'),
    evaluation,
  };

  const validInput = {
    applicationId: 'application-123',
    recruiterId: 'recruiter-123',
  };

  const execute = (overrides: Partial<typeof validInput> = {}) =>
    useCase.execute({
      ...validInput,
      ...overrides,
    });

  beforeEach(() => {
    sessionRepository = {
      findByApplicationId: vi.fn().mockResolvedValue(session),
    };

    useCase = new GetRecruiterInterviewReport(
      sessionRepository as unknown as InterviewSessionRepository
    );
  });

  it('should return the recruiter interview report successfully', async () => {
    const result = await execute();

    expect(result).toEqual({
      sessionId: 'session-123',
      applicationId: 'application-123',
      status: 'EVALUATED',
      totalScore: 85,
      submittedAt: session.submittedAt,
      evaluatedAt: session.evaluatedAt,
      evaluation,
    });
  });

  it('should reject an empty application ID', async () => {
    await expect(execute({ applicationId: '' })).rejects.toThrow('Application ID is required');

    expect(sessionRepository.findByApplicationId).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only application ID', async () => {
    await expect(execute({ applicationId: '   ' })).rejects.toThrow('Application ID is required');

    expect(sessionRepository.findByApplicationId).not.toHaveBeenCalled();
  });

  it('should reject an empty recruiter ID', async () => {
    await expect(execute({ recruiterId: '' })).rejects.toThrow('Recruiter ID is required');

    expect(sessionRepository.findByApplicationId).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only recruiter ID', async () => {
    await expect(execute({ recruiterId: '   ' })).rejects.toThrow('Recruiter ID is required');

    expect(sessionRepository.findByApplicationId).not.toHaveBeenCalled();
  });

  it('should find the session using the application ID', async () => {
    await execute();

    expect(sessionRepository.findByApplicationId).toHaveBeenCalledOnce();
    expect(sessionRepository.findByApplicationId).toHaveBeenCalledWith('application-123');
  });

  it('should reject access when the recruiter does not own the session', async () => {
    await expect(execute({ recruiterId: 'another-recruiter' })).rejects.toThrow(
      'Access denied to this interview report'
    );
  });

  it('should return NOT_STARTED when no interview session exists', async () => {
    sessionRepository.findByApplicationId.mockResolvedValue(null);

    const result = await execute();

    expect(result).toEqual({
      applicationId: 'application-123',
      status: 'NOT_STARTED',
      totalScore: null,
      evaluatedAt: null,
      evaluation: null,
    });
  });

  it('should return null score and dates when they are not available', async () => {
    sessionRepository.findByApplicationId.mockResolvedValue({
      ...session,
      status: 'IN_PROGRESS',
      totalScore: undefined,
      submittedAt: undefined,
      evaluatedAt: undefined,
      evaluation: undefined,
    });

    const result = await execute();

    expect(result.totalScore).toBeNull();
    expect(result.submittedAt).toBeNull();
    expect(result.evaluatedAt).toBeNull();
    expect(result.evaluation).toBeNull();
  });

  it('should return detailed evaluation information to the authorized recruiter', async () => {
    const result = await execute();

    expect(result.evaluation).toEqual(evaluation);
    expect(result.evaluation?.questionEvaluations).toHaveLength(1);
    expect(result.evaluation?.overallStrengths).toEqual(['Good technical knowledge']);
    expect(result.evaluation?.areasForImprovement).toEqual(['Improve communication']);
  });

  it('should propagate repository lookup errors', async () => {
    const error = new Error('Database lookup failed');

    sessionRepository.findByApplicationId.mockRejectedValue(error);

    await expect(execute()).rejects.toBe(error);
  });
});
