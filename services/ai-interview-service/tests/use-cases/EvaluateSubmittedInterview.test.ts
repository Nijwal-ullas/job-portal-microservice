import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EvaluateSubmittedInterview } from '../../src/application/use-cases/EvaluateSubmittedInterview.js';
import { InterviewSession } from '../../src/domain/entities/InterviewSession.js';

import type { InterviewSessionRepository } from '../../src/domain/repositories/InterviewSessionRepository.js';
import type { InterviewEvaluator } from '../../src/domain/repositories/InterviewEvaluator.js';
import type { InterviewEvaluation } from '../../src/domain/entities/InterviewSession.js';

describe('EvaluateSubmittedInterview', () => {
  let useCase: EvaluateSubmittedInterview;

  let sessionRepository: {
    findById: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  let interviewEvaluator: {
    evaluate: ReturnType<typeof vi.fn>;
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

  const evaluation: InterviewEvaluation = {
    totalScore: 80,
    summary: 'Good overall performance.',
    overallStrengths: ['Good technical understanding'],
    areasForImprovement: ['Improve code efficiency'],
    questionEvaluations: [
      {
        questionNumber: 2,
        score: 80,
        maxScore: 100,
        technicalAccuracy: 80,
        relevance: 80,
        completeness: 80,
        feedback: 'Good explanation.',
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
        feedback: 'Good solution.',
        strengths: ['Correct approach'],
        improvements: ['Improve code efficiency'],
      },
    ],
  };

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

  const submitSession = () => {
    session.saveAnswer(1, 'I am a full-stack developer.');
    session.saveAnswer(2, 'A closure is a function with access to its lexical scope.');
    session.saveAnswer(3, 'Use split, reverse and join.');
    session.submit();
  };

  const execute = (sessionId = 'session-123') => useCase.execute({ sessionId });

  beforeEach(() => {
    session = createSession();

    sessionRepository = {
      findById: vi.fn().mockResolvedValue(session),
      update: vi.fn().mockImplementation(async (updatedSession) => updatedSession),
    };

    interviewEvaluator = {
      evaluate: vi.fn().mockResolvedValue(evaluation),
    };

    useCase = new EvaluateSubmittedInterview(
      sessionRepository as unknown as InterviewSessionRepository,
      interviewEvaluator as unknown as InterviewEvaluator
    );
  });

  it('should evaluate a submitted interview successfully', async () => {
    submitSession();

    const result = await execute();

    expect(result.status).toBe('EVALUATED');
    expect(result.totalScore).toBe(80);
    expect(result.alreadyEvaluated).toBe(false);
    expect(result.evaluation).toEqual(evaluation);
  });

  it('should reject an empty session ID', async () => {
    await expect(execute('')).rejects.toThrow('Interview session ID is required');

    expect(sessionRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only session ID', async () => {
    await expect(execute('   ')).rejects.toThrow('Interview session ID is required');

    expect(sessionRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject when the interview session does not exist', async () => {
    sessionRepository.findById.mockResolvedValue(null);

    await expect(execute()).rejects.toThrow('Interview session not found');

    expect(interviewEvaluator.evaluate).not.toHaveBeenCalled();
  });

  it('should reject an interview that has not been submitted', async () => {
    await expect(execute()).rejects.toThrow('Only submitted interviews can be evaluated');

    expect(interviewEvaluator.evaluate).not.toHaveBeenCalled();
    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should reject an interview that is still in progress', async () => {
    session.saveAnswer(1, 'I am a developer.');

    await expect(execute()).rejects.toThrow('Only submitted interviews can be evaluated');
  });

  it('should pass the session questions and answers to the evaluator', async () => {
    submitSession();

    await execute();

    expect(interviewEvaluator.evaluate).toHaveBeenCalledWith({
      questions: session.questions,
      answers: session.answers,
    });
  });

  it('should persist the evaluation in the repository', async () => {
    submitSession();

    await execute();

    expect(sessionRepository.update).toHaveBeenCalledWith(session);
    expect(session.status).toBe('EVALUATED');
    expect(session.totalScore).toBe(80);
  });

  it('should return the session and application IDs', async () => {
    submitSession();

    const result = await execute();

    expect(result.sessionId).toBe('session-123');
    expect(result.applicationId).toBe('application-123');
  });

  it('should return the evaluation timestamp', async () => {
    submitSession();

    const result = await execute();

    expect(result.evaluatedAt).toBeInstanceOf(Date);
  });

  it('should return alreadyEvaluated as false for a new evaluation', async () => {
    submitSession();

    const result = await execute();

    expect(result.alreadyEvaluated).toBe(false);
  });

  it('should not evaluate an already evaluated interview again', async () => {
    submitSession();
    session.evaluate(evaluation);

    const result = await execute();

    expect(result.status).toBe('EVALUATED');
    expect(result.totalScore).toBe(80);
    expect(result.alreadyEvaluated).toBe(true);

    expect(interviewEvaluator.evaluate).not.toHaveBeenCalled();
    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should return the previously stored evaluation', async () => {
    submitSession();
    session.evaluate(evaluation);

    const result = await execute();

    expect(result.evaluation).toEqual(evaluation);
    expect(result.evaluatedAt).toBe(session.evaluatedAt);
  });

  it('should propagate session lookup errors', async () => {
    const error = new Error('Database lookup failed');

    sessionRepository.findById.mockRejectedValue(error);

    await expect(execute()).rejects.toBe(error);

    expect(interviewEvaluator.evaluate).not.toHaveBeenCalled();
  });

  it('should propagate AI evaluator errors', async () => {
    submitSession();

    const error = new Error('AI evaluation failed');

    interviewEvaluator.evaluate.mockRejectedValue(error);

    await expect(execute()).rejects.toBe(error);

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    submitSession();

    const error = new Error('Database update failed');

    sessionRepository.update.mockRejectedValue(error);

    await expect(execute()).rejects.toBe(error);
  });
});
