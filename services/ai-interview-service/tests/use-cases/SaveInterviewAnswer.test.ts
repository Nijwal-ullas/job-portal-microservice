import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SaveInterviewAnswer } from '../../src/application/use-cases/SaveInterviewAnswer.js';
import { InterviewSession } from '../../src/domain/entities/InterviewSession.js';

import type { InterviewSessionRepository } from '../../src/domain/repositories/InterviewSessionRepository.js';

describe('SaveInterviewAnswer', () => {
  let useCase: SaveInterviewAnswer;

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

  const execute = (
    overrides: Partial<{
      sessionId: string;
      workerId: string;
      questionNumber: number;
      answer: string;
    }> = {}
  ) =>
    useCase.execute({
      sessionId: 'session-123',
      workerId: 'worker-123',
      questionNumber: 1,
      answer: 'I am a full-stack developer.',
      ...overrides,
    });

  beforeEach(() => {
    session = createSession();

    sessionRepository = {
      findById: vi.fn().mockResolvedValue(session),
      update: vi.fn().mockImplementation(async (updatedSession) => updatedSession),
    };

    useCase = new SaveInterviewAnswer(sessionRepository as unknown as InterviewSessionRepository);
  });

  it('should save a valid answer', async () => {
    const result = await execute();

    expect(sessionRepository.findById).toHaveBeenCalledWith('session-123');
    expect(sessionRepository.update).toHaveBeenCalledWith(session);
    expect(result.savedAnswer?.answer).toBe('I am a full-stack developer.');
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

  it.each([1.5, 0.5, NaN, Infinity, -Infinity])(
    'should reject invalid question number %s',
    async (questionNumber) => {
      await expect(execute({ questionNumber })).rejects.toThrow('Invalid question number');

      expect(sessionRepository.findById).not.toHaveBeenCalled();
    }
  );

  it('should allow a positive integer question number', async () => {
    await expect(execute({ questionNumber: 2 })).resolves.toBeDefined();
  });

  it('should reject an empty answer', async () => {
    await expect(execute({ answer: '' })).rejects.toThrow('Answer cannot be empty');

    expect(sessionRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only answer', async () => {
    await expect(execute({ answer: '   ' })).rejects.toThrow('Answer cannot be empty');
  });

  it('should reject a non-string answer', async () => {
    await expect(
      useCase.execute({
        sessionId: 'session-123',
        workerId: 'worker-123',
        questionNumber: 1,
        answer: 123 as unknown as string,
      })
    ).rejects.toThrow('Answer cannot be empty');
  });

  it('should accept an answer containing exactly 10000 characters', async () => {
    const answer = 'a'.repeat(10000);

    const result = await execute({ answer });

    expect(result.savedAnswer?.answer).toBe(answer);
  });

  it('should reject an answer exceeding 10000 characters', async () => {
    await expect(execute({ answer: 'a'.repeat(10001) })).rejects.toThrow(
      'Answer cannot exceed 10000 characters'
    );

    expect(sessionRepository.findById).not.toHaveBeenCalled();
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
    await expect(execute({ workerId: 'another-worker' })).rejects.toThrow(
      'Access denied to this interview session'
    );

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should save an answer for the correct worker', async () => {
    const result = await execute();

    expect(result.sessionId).toBe('session-123');
    expect(result.status).toBe('IN_PROGRESS');
    expect(result.savedAnswer?.questionNumber).toBe(1);
  });

  it('should update an existing answer instead of duplicating it', async () => {
    await execute({ answer: 'First answer' });
    await execute({ answer: 'Updated answer' });

    expect(session.answers).toHaveLength(1);
    expect(session.answers[0].answer).toBe('Updated answer');
  });

  it('should advance the current question number after saving an answer', async () => {
    await execute({ questionNumber: 1 });

    expect(session.currentQuestionNumber).toBe(2);
  });

  it('should not advance beyond the last question', async () => {
    await execute({ questionNumber: 3 });

    expect(session.currentQuestionNumber).toBe(3);
  });

  it('should reject a question number that does not exist', async () => {
    await expect(execute({ questionNumber: 4 })).rejects.toThrow('Interview question not found');

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should reject saving an answer to an already submitted interview', async () => {
    session.saveAnswer(1, 'First answer');
    session.saveAnswer(2, 'Second answer');
    session.saveAnswer(3, 'Third answer');
    session.submit();

    await expect(execute()).rejects.toThrow('Submitted interview answers cannot be changed');

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should reject saving an answer to an evaluated interview', async () => {
    session.saveAnswer(1, 'First answer');
    session.saveAnswer(2, 'Second answer');
    session.saveAnswer(3, 'Third answer');
    session.submit();

    session.evaluate({
      totalScore: 80,
      summary: 'Good performance',
      overallStrengths: ['Strong technical knowledge', 'Clear communication'],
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

    await expect(execute()).rejects.toThrow('Submitted interview answers cannot be changed');

    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  it('should return the updated session details', async () => {
    const result = await execute();

    expect(result).toEqual({
      sessionId: 'session-123',
      status: 'IN_PROGRESS',
      currentQuestionNumber: 2,
      totalQuestions: 3,
      savedAnswer: expect.objectContaining({
        questionNumber: 1,
        answer: 'I am a full-stack developer.',
      }),
    });
  });

  it('should propagate repository update errors', async () => {
    const error = new Error('Database update failed');

    sessionRepository.update.mockRejectedValue(error);

    await expect(execute()).rejects.toBe(error);
  });
});
