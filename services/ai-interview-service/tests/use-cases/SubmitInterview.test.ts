import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SubmitInterview } from '../../src/application/use-cases/SubmitInterview.js';
import { InterviewSession } from '../../src/domain/entities/InterviewSession.js';

import type { InterviewSessionRepository } from '../../src/domain/repositories/InterviewSessionRepository.js';

describe('SubmitInterview', () => {
  let useCase: SubmitInterview;

  let sessionRepository: {
    findById: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  let session: InterviewSession;

  const questions = [
    {
      questionNumber: 1,
      question: 'Tell me about yourself.',
      category: 'Introduction',
      type: 'INTRODUCTION' as const,
      difficulty: 'EASY' as const,
      expectedSkills: [],
    },
    {
      questionNumber: 2,
      question: 'Explain JavaScript closures.',
      category: 'Technical',
      type: 'THEORY' as const,
      difficulty: 'MEDIUM' as const,
      expectedSkills: ['JavaScript'],
    },
    {
      questionNumber: 3,
      question: 'Write a function to reverse a string.',
      category: 'Coding',
      type: 'CODING' as const,
      difficulty: 'MEDIUM' as const,
      expectedSkills: ['JavaScript'],
    },
  ];

  const createSession = () =>
    InterviewSession.create({
      id: 'session-123',
      applicationId: 'application-123',
      workerId: 'worker-123',
      jobId: 'job-123',
      recruiterId: 'recruiter-123',
      status: 'NOT_STARTED',
      questions,
      answers: [],
      currentQuestionNumber: 1,
    });

  const answerAllQuestions = (targetSession: InterviewSession) => {
    targetSession.saveAnswer(1, 'I am a full-stack developer.');
    targetSession.saveAnswer(2, 'A closure retains access to its lexical scope.');
    targetSession.saveAnswer(3, 'I would use a two-pointer approach.');
  };

  const execute = (
    overrides: Partial<{
      sessionId: string;
      workerId: string;
    }> = {}
  ) =>
    useCase.execute({
      sessionId: 'session-123',
      workerId: 'worker-123',
      ...overrides,
    });

  beforeEach(() => {
    session = createSession();

    sessionRepository = {
      findById: vi.fn().mockResolvedValue(session),
      update: vi.fn().mockImplementation(async (updatedSession) => updatedSession),
    };

    useCase = new SubmitInterview(sessionRepository as unknown as InterviewSessionRepository);
  });

  it('should submit an interview successfully', async () => {
    answerAllQuestions(session);

    const result = await execute();

    expect(result.sessionId).toBe('session-123');
    expect(result.applicationId).toBe('application-123');
    expect(result.status).toBe('SUBMITTED');
    expect(result.submittedAt).toBeInstanceOf(Date);
    expect(result.totalQuestions).toBe(3);
    expect(result.answeredQuestions).toBe(3);
  });

  it('should find the session using the supplied session ID', async () => {
    answerAllQuestions(session);

    await execute();

    expect(sessionRepository.findById).toHaveBeenCalledWith('session-123');
  });

  it('should update the repository after successful submission', async () => {
    answerAllQuestions(session);

    await execute();

    expect(sessionRepository.update).toHaveBeenCalledWith(session);
    expect(session.status).toBe('SUBMITTED');
  });

  it('should reject an empty session ID', async () => {
    await expect(execute({ sessionId: '' })).rejects.toThrow('Interview session ID is required');

    expect(sessionRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only session ID', async () => {
    await expect(execute({ sessionId: '   ' })).rejects.toThrow('Interview session ID is required');
  });

  it('should reject an empty worker ID', async () => {
    await expect(execute({ workerId: '' })).rejects.toThrow('Worker ID is required');

    expect(sessionRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only worker ID', async () => {
    await expect(execute({ workerId: '   ' })).rejects.toThrow('Worker ID is required');
  });

  it('should reject when the interview session does not exist', async () => {
    sessionRepository.findById.mockResolvedValue(null);

    await expect(execute()).rejects.toThrow('Interview session not found');

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate session lookup errors', async () => {
    const error = new Error('Database unavailable');

    sessionRepository.findById.mockRejectedValue(error);

    await expect(execute()).rejects.toBe(error);
  });

  it('should reject access from another worker', async () => {
    answerAllQuestions(session);

    await expect(execute({ workerId: 'another-worker' })).rejects.toThrow(
      'Access denied to this interview session'
    );

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should reject submission when no questions have been answered', async () => {
    await expect(execute()).rejects.toThrow(
      'Please answer all questions before submitting. 3 question(s) unanswered'
    );

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should reject submission when some questions remain unanswered', async () => {
    session.saveAnswer(1, 'I am a full-stack developer.');
    session.saveAnswer(2, 'A closure retains its lexical scope.');

    await expect(execute()).rejects.toThrow(
      'Please answer all questions before submitting. 1 question(s) unanswered'
    );

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should allow submission when all questions are answered', async () => {
    answerAllQuestions(session);

    await expect(execute()).resolves.toMatchObject({
      status: 'SUBMITTED',
      totalQuestions: 3,
      answeredQuestions: 3,
    });
  });

  it('should reject submitting an already submitted interview', async () => {
    answerAllQuestions(session);
    session.submit();

    await expect(execute()).rejects.toThrow('Interview has already been submitted');

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should reject submitting an evaluated interview', async () => {
    answerAllQuestions(session);
    session.submit();

    session.evaluate({
      totalScore: 80,
      summary: 'Good performance',
      overallStrengths: ['Strong technical knowledge'],
      areasForImprovement: ['Improve problem-solving efficiency'],
      questionEvaluations: [
        {
          questionNumber: 2,
          score: 80,
          maxScore: 100,
          technicalAccuracy: 80,
          relevance: 80,
          completeness: 80,
          feedback: 'Good explanation',
          strengths: ['Clear explanation'],
          improvements: ['Provide more examples'],
        },
        {
          questionNumber: 3,
          score: 80,
          maxScore: 100,
          technicalAccuracy: 80,
          relevance: 80,
          completeness: 80,
          feedback: 'Good solution',
          strengths: ['Correct approach'],
          improvements: ['Improve code efficiency'],
        },
      ],
    });

    await expect(execute()).rejects.toThrow('Interview has already been submitted');

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should return the correct submission timestamp', async () => {
    answerAllQuestions(session);

    const result = await execute();

    expect(result.submittedAt).toEqual(session.submittedAt);
    expect(result.submittedAt).toBeInstanceOf(Date);
  });

  it('should return the correct question counts', async () => {
    answerAllQuestions(session);

    const result = await execute();

    expect(result.totalQuestions).toBe(3);
    expect(result.answeredQuestions).toBe(3);
  });

  it('should propagate repository update errors', async () => {
    answerAllQuestions(session);

    const error = new Error('Database update failed');

    sessionRepository.update.mockRejectedValue(error);

    await expect(execute()).rejects.toBe(error);
  });
});
